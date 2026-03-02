
import type { AnalysisEdge, AnalysisNode, AnalysisResult, Confidence, ControllerEntry, EdgeType, ExternalRequest, ModelEntry, NodeType, RouteEntry, TableRef, ServiceEntry } from '@/core/types';
import { simpleHash } from '../scanners/requestScanner';
import type { ModelScanResult } from '../scanners/modelScanner';

// ─── Deterministic ID system ─────────────────────────────────────────────────

function normalize(s: string): string {
    return s.toLowerCase().replace(/[^a-z0-9_@:/.-]/g, '_');
}

export const nodeId = {
    route: (method: string, path: string) => `route:${normalize(method)}:${normalize(path)}`,
    controller: (fqcn: string) => `controller:${normalize(fqcn)}`,
    method: (fqcn: string, methodName: string) => `method:${normalize(fqcn)}@${normalize(methodName)}`,
    model: (fqcn: string) => `model:${normalize(fqcn)}`,
    table: (name: string) => `table:${normalize(name)}`,
    service: (fqcn: string) => `service:${normalize(fqcn)}`,
    middleware: (name: string) => `middleware:${normalize(name)}`,
    event: (fqcn: string) => `event:${normalize(fqcn)}`,
    request: (url: string) => `request:${simpleHash(normalize(url))}`,
    requestDynamic: (expr: string) => `request:dynamic:${simpleHash(normalize(expr))}`,
    file: (path: string) => `file:${normalize(path)}`,
};

export function edgeId(type: EdgeType, from: string, to: string): string {
    return `edge:${type}:${from}:${to}`;
}

// ─── Node creation helpers ────────────────────────────────────────────────────

function makeNode(
    id: string, type: NodeType, label: string, meta: Record<string, unknown>, confidence: Confidence,
    existing?: AnalysisNode
): AnalysisNode {
    return {
        id, type, label, meta, confidence,
        // Preserve UI position if node existed before
        position: existing?.position,
    };
}

function makeEdge(
    from: string, to: string, type: EdgeType, label: string,
    meta: Record<string, unknown>, confidence: Confidence
): AnalysisEdge {
    return { id: edgeId(type, from, to), from, to, type, label, meta, confidence };
}

// ─── Build Graph ──────────────────────────────────────────────────────────────

interface BuildInput {
    routes: RouteEntry[];
    controllers: ControllerEntry[];
    models: ModelEntry[];
    tables: TableRef[];
    requests: ExternalRequest[];
    services: ServiceEntry[];
    projectName: string;
    filesScanned: number;
    phpFiles: number;
}

export function buildGraph(input: BuildInput, previous?: AnalysisResult): AnalysisResult {
    const { routes, controllers, models, tables, requests, services, projectName, filesScanned, phpFiles } = input;

    // Build a lookup of previous nodes (for position preservation)
    const prevNodes = new Map<string, AnalysisNode>(previous?.nodes.map((n: { id: any; }) => [n.id, n]) ?? []);

    const nodesMap = new Map<string, AnalysisNode>();
    const edgesMap = new Map<string, AnalysisEdge>();

    function addNode(node: AnalysisNode) {
        nodesMap.set(node.id, node);
    }
    function addEdge(edge: AnalysisEdge) {
        edgesMap.set(edge.id, edge);
    }

    // ── 1. Controllers ──────────────────────────────────────────────────────────
    const controllerMethodMap = new Map<string, Set<string>>();

    for (const ctrl of controllers) {
        const ctrlId = nodeId.controller(ctrl.fqcn);
        addNode(makeNode(ctrlId, 'controller', ctrl.className, { fqcn: ctrl.fqcn, file: ctrl.file }, 'high', prevNodes.get(ctrlId)));

        controllerMethodMap.set(ctrl.fqcn, new Set(ctrl.methods));
        for (const method of ctrl.methods) {
            const mId = nodeId.method(ctrl.fqcn, method);
            addNode(makeNode(mId, 'method', `${ctrl.className}::${method}`, { fqcn: ctrl.fqcn, method, file: ctrl.file }, 'high', prevNodes.get(mId)));
            // Controller → Method
            addEdge(makeEdge(ctrlId, mId, 'calls', 'has method', {}, 'high'));
        }
    }

    // ── 2. Models ───────────────────────────────────────────────────────────────
    const modelTableMap = new Map<string, string>(); // fqcn → tableName

    for (const model of models) {
        const mId = nodeId.model(model.fqcn);
        const confidence: Confidence = model.tableInferred ? 'medium' : 'high';
        addNode(makeNode(mId, 'model', model.className, {
            fqcn: model.fqcn, file: model.file,
            tableName: model.tableName, tableInferred: model.tableInferred
        }, confidence, prevNodes.get(mId)));

        if (model.tableName) {
            modelTableMap.set(model.fqcn, model.tableName);
            const tId = nodeId.table(model.tableName);
            addNode(makeNode(tId, 'table', model.tableName, { method: 'model' }, confidence, prevNodes.get(tId)));
            addEdge(makeEdge(mId, tId, 'queries', model.tableInferred ? 'queries (inferred)' : 'queries', { inferred: model.tableInferred }, confidence));
        }

        // Eloquent relation edges (Model → Model)
        const richModel = model as unknown as ModelScanResult;
        if (Array.isArray(richModel.relations)) {
            for (const rel of richModel.relations) {
                const relatedFqcn = rel.relatedFqcn ?? rel.relatedModel;
                const targetId = nodeId.model(relatedFqcn);
                if (!nodesMap.has(targetId)) {
                    // Create stub model if not yet scanned
                    addNode(makeNode(targetId, 'model', rel.relatedModel, { fqcn: relatedFqcn, file: 'unknown' }, rel.confidence, prevNodes.get(targetId)));
                }
                addEdge(makeEdge(mId, targetId, 'modelRelation', rel.type, { relationType: rel.type }, rel.confidence));
            }
        }
    }

    // ── 2.5 Services ──────────────────────────────────────────────────────────
    for (const svc of services) {
        const sId = nodeId.service(svc.fqcn);
        addNode(makeNode(sId, 'service', svc.className, {
            fqcn: svc.fqcn, file: svc.file, methods: svc.methods,
            injectedClasses: svc.injectedClasses, lineCount: svc.lineCount,
        }, 'high', prevNodes.get(sId)));

        // Service → injected models
        for (const dep of svc.injectedClasses) {
            // Check if dep is a model
            const matchedModel = models.find(
                m => m.className === dep || m.fqcn === dep || m.fqcn.endsWith(`\\${dep}`)
            );
            if (matchedModel) {
                const mId = nodeId.model(matchedModel.fqcn);
                addEdge(makeEdge(sId, mId, 'injects', 'uses model', { dep }, 'medium'));
            }
        }
    }

    // ── 3. Tables ──────────────────────────────────────────────────────────
    for (const ref of tables) {
        if (!ref.tableName || ref.tableName.startsWith('$')) {
            // Dynamic reference – low confidence table node
            const tId = nodeId.table(ref.tableName);
            if (!nodesMap.has(tId)) {
                addNode(makeNode(tId, 'table', ref.tableName, { dynamic: true, file: ref.file }, 'low', prevNodes.get(tId)));
            }
            continue;
        }
        const tId = nodeId.table(ref.tableName);
        const existing = nodesMap.get(tId);
        if (!existing) {
            addNode(makeNode(tId, 'table', ref.tableName, { method: ref.method, file: ref.file }, ref.confidence, prevNodes.get(tId)));
        } else if (confidenceRank(ref.confidence) > confidenceRank(existing.confidence)) {
            // Upgrade confidence
            nodesMap.set(tId, { ...existing, confidence: ref.confidence });
        }
    }

    // ── 4. Routes ────────────────────────────────────────────────────────────────
    const routedMethods = new Set<string>(); // tracks method nodes that have routes

    for (const route of routes) {
        const primaryMethod = route.method[0] ?? 'GET';
        const rId = nodeId.route(route.method.join('|'), route.path);
        const label = `${route.method.join('|')} ${route.path}`;
        addNode(makeNode(rId, 'route', label, {
            method: route.method, path: route.path, name: route.name,
            middleware: route.middleware, file: route.file, line: route.line,
            isResource: route.isResource
        }, 'high', prevNodes.get(rId)));

        if (route.controllerClass && route.controllerMethod) {
            // Try to match controller FQCN (might be short name)
            const matchedCtrl = controllers.find(
                c => c.className === route.controllerClass || c.fqcn === route.controllerClass ||
                    c.fqcn.endsWith(`\\${route.controllerClass}`)
            );
            const fqcn = matchedCtrl?.fqcn ?? route.controllerClass;
            const mId = nodeId.method(fqcn, route.controllerMethod);
            const ctrlId = nodeId.controller(fqcn);

            // Ensure nodes exist even if controller wasn't scanned
            if (!nodesMap.has(ctrlId)) {
                addNode(makeNode(ctrlId, 'controller', route.controllerClass!, { fqcn, file: route.file }, 'medium', prevNodes.get(ctrlId)));
            }
            if (!nodesMap.has(mId)) {
                addNode(makeNode(mId, 'method', `${route.controllerClass}::${route.controllerMethod}`,
                    { fqcn, method: route.controllerMethod, file: route.file }, 'medium', prevNodes.get(mId)));
            }

            addEdge(makeEdge(rId, mId, 'routesTo', 'routes to', { method: primaryMethod }, 'high'));
            routedMethods.add(mId);
        }
    }

    // ── 5. Mark orphan controllers (no incoming routesTo edge) ────────────────
    // Done in building insights, not here.

    // ── 6. External Requests ─────────────────────────────────────────────────
    for (const req of requests) {
        const nodeType = req.isDynamic ? 'request-dynamic' : 'request';
        const rId = req.isDynamic
            ? nodeId.requestDynamic(req.rawExpression)
            : nodeId.request(req.url!);
        const label = req.isDynamic
            ? `Dynamic ${req.method} (${req.file.split(/[\\/]/).pop()})`
            : `${req.method} ${req.host ?? req.url}`;

        addNode(makeNode(rId, nodeType, label, {
            url: req.url, host: req.host, method: req.method,
            rawExpression: req.rawExpression, file: req.file, line: req.line, isDynamic: req.isDynamic
        }, req.isDynamic ? 'low' : 'high', prevNodes.get(rId)));
    }

    // ── 7. Confidence Propagation ─────────────────────────────────────────────
    // If a table is only known via raw SQL → upgrade edge confidence is already medium
    // Handled inline above via TableRef.confidence

    // ── 8. Build Index ────────────────────────────────────────────────────────
    const index = { tables: {} as Record<string, string[]>, models: {} as Record<string, string[]>, controllers: {} as Record<string, string[]> };

    for (const [id, node] of nodesMap) {
        if (node.type === 'table') {
            const name = node.label;
            index.tables[name] = [...(index.tables[name] ?? []), id];
        } else if (node.type === 'model') {
            const name = node.label;
            index.models[name] = [...(index.models[name] ?? []), id];
        } else if (node.type === 'controller') {
            const name = node.label;
            index.controllers[name] = [...(index.controllers[name] ?? []), id];
        }
    }

    const nodes = [...nodesMap.values()];
    const edges = [...edgesMap.values()];

    return {
        version: '1.0.0',
        generatedAt: new Date().toISOString(),
        project: { name: projectName, rootHint: '' },
        stats: {
            filesScanned, phpFiles,
            routes: routes.length,
            controllers: controllers.length,
            models: models.length,
            tables: [...nodesMap.values()].filter(n => n.type === 'table').length,
            requests: requests.length,
            nodes: nodes.length,
            edges: edges.length,
        },
        nodes,
        edges,
        index,
        warnings: [],
    };
}

// ─── Merge Strategy ────────────────────────────────────────────────────────

export function mergeAnalysis(oldResult: AnalysisResult, newResult: AnalysisResult): AnalysisResult {
    // Build map from old result to preserve positions and UI state
    const oldNodes = new Map(oldResult.nodes.map((n: { id: any; }) => [n.id, n]));

    const mergedNodes = newResult.nodes.map((n: { id: unknown; }) => {
        const old: any = oldNodes.get(n.id);
        return old ? { ...n, position: old.position } : n;
    });

    // Recalculate everything else from newResult (edges, stats, index)
    return {
        ...newResult,
        nodes: mergedNodes,
    };
}

function confidenceRank(c: Confidence): number {
    return c === 'high' ? 3 : c === 'medium' ? 2 : 1;
}
