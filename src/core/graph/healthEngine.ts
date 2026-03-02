import type { AnalysisResult, ProjectHealth } from '../types';

/**
 * Compose a Project Health Score (0–100) from multiple dimensions.
 * All computation is stateless and deterministic.
 */
export function computeHealth(analysis: AnalysisResult): ProjectHealth {
    const { nodes, edges } = analysis;

    const routeNodes = nodes.filter(n => n.type === 'route');
    const modelNodes = nodes.filter(n => n.type === 'model');
    const controllerNodes = nodes.filter(n => n.type === 'controller');
    const requestNodes = nodes.filter(n => n.type === 'request' || n.type === 'request-dynamic');

    // 1. Raw SQL ratio (lower = better)
    const rawSqlEdges = edges.filter(e => e.meta?.rawSQL === true).length;
    const queryEdges = edges.filter(e => e.type === 'queries').length || 1;
    const rawSqlRatio = Math.min(rawSqlEdges / queryEdges, 1);
    const rawSqlScore = Math.round((1 - rawSqlRatio) * 100);

    // 2. Dead code ratio (orphan controllers + dead models vs total)
    const incomingByNode = new Map<string, number>();
    for (const edge of edges) {
        incomingByNode.set(edge.to, (incomingByNode.get(edge.to) ?? 0) + 1);
    }
    const outgoingByNode = new Map<string, number>();
    for (const edge of edges) {
        outgoingByNode.set(edge.from, (outgoingByNode.get(edge.from) ?? 0) + 1);
    }
    const orphanControllers = controllerNodes.filter(n => !incomingByNode.has(n.id)).length;
    const deadModels = modelNodes.filter(n => !incomingByNode.has(n.id)).length;
    const deadCodeCount = orphanControllers + deadModels;
    const deadCodeRatio = Math.min(deadCodeCount / Math.max(controllerNodes.length + modelNodes.length, 1), 1);
    const deadCodeScore = Math.round((1 - deadCodeRatio) * 100);

    // 3. Middleware coverage (fraction of routes with middleware)
    const routesWithMiddleware = routeNodes.filter(n => {
        const mw = n.meta?.middleware as string[] | undefined;
        return Array.isArray(mw) && mw.length > 0;
    }).length;
    const middlewareCoverage = routeNodes.length > 0 ? routesWithMiddleware / routeNodes.length : 1;
    const middlewareScore = Math.round(middlewareCoverage * 100);

    // 4. Dynamic request ratio (lower = better)
    const dynamicRequests = requestNodes.filter(n => n.type === 'request-dynamic').length;
    const dynamicRequestRatio = requestNodes.length > 0 ? dynamicRequests / requestNodes.length : 0;
    const dynamicScore = Math.round((1 - dynamicRequestRatio) * 100);

    // 5. Relation completeness: models with declared relations vs total models
    const modelsWithRelations = modelNodes.filter(n => {
        const rels = n.meta?.relations as unknown[];
        return Array.isArray(rels) && rels.length > 0;
    }).length;
    const relationCompleteness = modelNodes.length > 0 ? modelsWithRelations / modelNodes.length : 1;
    const relationScore = Math.round(relationCompleteness * 100);

    // 6. Security: routes without auth middleware
    const routesWithAuth = routeNodes.filter(n => {
        const mw = n.meta?.middleware as string[] | undefined;
        return Array.isArray(mw) && mw.some(m => m.includes('auth') || m.includes('sanctum') || m.includes('jwt'));
    }).length;
    const securityScore = routeNodes.length > 0
        ? Math.round((routesWithAuth / routeNodes.length) * 100)
        : 100;

    // Composite score (weighted)
    const score = Math.round(
        rawSqlScore * 0.20 +
        deadCodeScore * 0.20 +
        middlewareScore * 0.20 +
        dynamicScore * 0.10 +
        relationScore * 0.15 +
        securityScore * 0.15
    );

    return {
        score,
        securityScore,
        deadCodeRatio,
        rawSqlRatio,
        middlewareCoverage,
        relationCompleteness,
        dynamicRequestRatio,
        breakdown: [
            { label: 'Eloquent Usage', score: rawSqlScore, detail: `${Math.round(rawSqlRatio * 100)}% of queries use raw SQL` },
            { label: 'Dead Code', score: deadCodeScore, detail: `${deadCodeCount} orphan controllers/models` },
            { label: 'Middleware Coverage', score: middlewareScore, detail: `${Math.round(middlewareCoverage * 100)}% of routes have middleware` },
            { label: 'Auth Coverage', score: securityScore, detail: `${routesWithAuth}/${routeNodes.length} routes protected` },
            { label: 'Model Relations', score: relationScore, detail: `${modelsWithRelations}/${modelNodes.length} models have relations` },
            { label: 'Dynamic URLs', score: dynamicScore, detail: `${dynamicRequests} unresolvable HTTP targets` },
        ],
    };
}
