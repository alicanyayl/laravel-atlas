import type { AnalysisResult, InsightsResult, TableInsight, ControllerInsight, ModelInsight, RawSQLHotspot, HostGroup } from '../types';

export function computeInsights(result: AnalysisResult): InsightsResult {
    const { nodes, edges, index } = result;

    const nodeMap = new Map(nodes.map(n => [n.id, n]));

    // ── Top referenced tables ───────────────────────────────────────────────────
    const tableRefCount = new Map<string, { count: number; files: Set<string> }>();

    // Count how many edges point to each table node
    for (const edge of edges) {
        const target = nodeMap.get(edge.to);
        if (target?.type === 'table') {
            const entry = tableRefCount.get(target.id) ?? { count: 0, files: new Set() };
            entry.count++;
            const srcNode = nodeMap.get(edge.from);
            if (srcNode?.meta?.file) entry.files.add(srcNode.meta.file as string);
            tableRefCount.set(target.id, entry);
        }
    }

    const topTables: TableInsight[] = [...tableRefCount.entries()]
        .sort(([, a], [, b]) => b.count - a.count)
        .slice(0, 10)
        .map(([id, { count, files }]) => {
            const node = nodeMap.get(id);
            return {
                tableName: node?.label ?? id,
                referenceCount: count,
                nodeIds: [id],
                topFiles: [...files].slice(0, 3),
            };
        });

    // ── Orphan controllers / methods ─────────────────────────────────────────
    // Controllers with no incoming routesTo edge to any of their methods
    const routedMethodIds = new Set(
        edges.filter(e => e.type === 'routesTo').map(e => e.to)
    );

    const orphanControllers: ControllerInsight[] = [];

    for (const ctrlNode of nodes.filter(n => n.type === 'controller')) {
        const methods = edges
            .filter(e => e.from === ctrlNode.id && e.type === 'calls')
            .map(e => nodeMap.get(e.to))
            .filter(Boolean);

        const orphanMethods = methods
            .filter(m => m && !routedMethodIds.has(m.id))
            .map(m => (m!.meta.method as string) ?? m!.label);

        if (orphanMethods.length > 0) {
            orphanControllers.push({
                controllerFqcn: (ctrlNode.meta.fqcn as string) ?? ctrlNode.id,
                className: ctrlNode.label,
                orphanMethods,
                file: (ctrlNode.meta.file as string) ?? '',
            });
        }
    }

    // ── Dead models (no incoming edges except defines) ──────────────────────
    const modelIncomingEdges = new Map<string, number>();
    for (const edge of edges) {
        if (edge.type === 'defines') continue;
        if (nodeMap.get(edge.to)?.type === 'model') {
            modelIncomingEdges.set(edge.to, (modelIncomingEdges.get(edge.to) ?? 0) + 1);
        }
        // Also count outgoing from the model (if model has outgoing calls etc.)
    }
    const modelUsageEdges = new Map<string, number>();
    for (const edge of edges) {
        if (nodeMap.get(edge.from)?.type === 'method') {
            // Check if this method file references the model
            const srcMeta = nodeMap.get(edge.from)?.meta;
            if (srcMeta) modelUsageEdges.set(edge.from, (modelUsageEdges.get(edge.from) ?? 0) + 1);
        }
    }

    const deadModels: ModelInsight[] = nodes
        .filter(n => n.type === 'model')
        .filter(n => {
            const incomingCount = edges.filter(e => e.to === n.id && e.type !== 'defines').length;
            return incomingCount === 0;
        })
        .map(n => ({
            modelFqcn: (n.meta.fqcn as string) ?? n.id,
            className: n.label,
            file: (n.meta.file as string) ?? '',
        }));

    // ── Raw SQL hotspots ─────────────────────────────────────────────────────
    const rawSQLFiles = new Map<string, string[]>();
    for (const node of nodes) {
        if (node.type === 'table' && (node.meta.method as string) === 'raw-sql') {
            const f = node.meta.file as string;
            if (f) {
                const arr = rawSQLFiles.get(f) ?? [];
                arr.push(node.id);
                rawSQLFiles.set(f, arr);
            }
        }
    }
    const rawSQLHotspots: RawSQLHotspot[] = [...rawSQLFiles.entries()]
        .sort(([, a], [, b]) => b.length - a.length)
        .slice(0, 10)
        .map(([file, nodeIds]) => ({ file, count: nodeIds.length, nodeIds }));

    // ── External requests by host ─────────────────────────────────────────
    const hostMap = new Map<string, string[]>();
    for (const node of nodes) {
        if (node.type === 'request' || node.type === 'request-dynamic') {
            const host = (node.meta.host as string) ?? 'dynamic';
            const arr = hostMap.get(host) ?? [];
            arr.push(node.id);
            hostMap.set(host, arr);
        }
    }
    const requestsByHost: HostGroup[] = [...hostMap.entries()]
        .sort(([, a], [, b]) => b.length - a.length)
        .map(([host, nodeIds]) => ({ host, count: nodeIds.length, nodeIds }));

    return { topTables, orphanControllers, deadModels, rawSQLHotspots, requestsByHost };
}
