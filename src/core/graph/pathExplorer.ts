import type { AnalysisNode, AnalysisEdge, PathResult } from '../types';

/** Build adjacency map: nodeId → sorted list of neighbor IDs */
function buildAdjacency(edges: AnalysisEdge[]): Map<string, string[]> {
    const adj = new Map<string, string[]>();
    for (const edge of edges) {
        if (!adj.has(edge.from)) adj.set(edge.from, []);
        adj.get(edge.from)!.push(edge.to);
    }
    // Sort each neighbor list for determinism
    for (const [, neighbors] of adj) neighbors.sort();
    return adj;
}

/**
 * DFS-based path finder.
 * Returns all directed paths from sourceId to targetId
 * with maximum depth `maxDepth` (default 8).
 * Results are deterministic (adjacency sorted).
 */
export function findAllPaths(
    nodes: AnalysisNode[],
    edges: AnalysisEdge[],
    sourceId: string,
    targetId: string,
    maxDepth = 8
): PathResult[] {
    const nodeSet = new Set(nodes.map(n => n.id));
    if (!nodeSet.has(sourceId) || !nodeSet.has(targetId)) return [];
    if (sourceId === targetId) return [{ nodes: [sourceId], length: 1 }];

    const adj = buildAdjacency(edges);
    const results: PathResult[] = [];
    const visited = new Set<string>();

    function dfs(current: string, path: string[]) {
        if (path.length > maxDepth) return;
        if (current === targetId) {
            results.push({ nodes: [...path], length: path.length });
            return;
        }
        const neighbors = adj.get(current) ?? [];
        for (const next of neighbors) {
            if (!visited.has(next)) {
                visited.add(next);
                path.push(next);
                dfs(next, path);
                path.pop();
                visited.delete(next);
            }
        }
    }

    visited.add(sourceId);
    dfs(sourceId, [sourceId]);

    // Sort results by length for determinism (shortest first)
    results.sort((a, b) => a.length - b.length);
    return results;
}

/**
 * Compute BFS upstream (ancestors) from a node.
 * Returns set of node IDs that can reach `nodeId`.
 */
export function bfsUpstream(
    edges: AnalysisEdge[],
    nodeId: string,
    maxDepth = 6
): Set<string> {
    // Reverse adjacency
    const revAdj = new Map<string, string[]>();
    for (const edge of edges) {
        if (!revAdj.has(edge.to)) revAdj.set(edge.to, []);
        revAdj.get(edge.to)!.push(edge.from);
    }

    const visited = new Set<string>([nodeId]);
    const queue: Array<{ id: string; depth: number }> = [{ id: nodeId, depth: 0 }];

    while (queue.length > 0) {
        const { id, depth } = queue.shift()!;
        if (depth >= maxDepth) continue;
        for (const prev of revAdj.get(id) ?? []) {
            if (!visited.has(prev)) {
                visited.add(prev);
                queue.push({ id: prev, depth: depth + 1 });
            }
        }
    }
    return visited;
}

/**
 * Compute BFS downstream (descendants) from a node.
 * Returns set of node IDs reachable from `nodeId`.
 */
export function bfsDownstream(
    edges: AnalysisEdge[],
    nodeId: string,
    maxDepth = 6
): Set<string> {
    const adj = buildAdjacency(edges);
    const visited = new Set<string>([nodeId]);
    const queue: Array<{ id: string; depth: number }> = [{ id: nodeId, depth: 0 }];

    while (queue.length > 0) {
        const { id, depth } = queue.shift()!;
        if (depth >= maxDepth) continue;
        for (const next of adj.get(id) ?? []) {
            if (!visited.has(next)) {
                visited.add(next);
                queue.push({ id: next, depth: depth + 1 });
            }
        }
    }
    return visited;
}

/**
 * BFS neighborhood (direct neighbors only).
 */
export function bfsNeighbors(edges: AnalysisEdge[], nodeId: string): Set<string> {
    const result = new Set<string>([nodeId]);
    for (const edge of edges) {
        if (edge.from === nodeId) result.add(edge.to);
        if (edge.to === nodeId) result.add(edge.from);
    }
    return result;
}

/**
 * Find the root route node(s) that eventually reach `nodeId`.
 */
export function findRootRoutes(nodes: AnalysisNode[], edges: AnalysisEdge[], nodeId: string): string[] {
    const upstream = bfsUpstream(edges, nodeId);
    return nodes
        .filter(n => n.type === 'route' && upstream.has(n.id))
        .map(n => n.id)
        .sort();
}

/**
 * Find leaf nodes reachable from `nodeId` (no outgoing edges).
 */
export function findLeaves(nodes: AnalysisNode[], edges: AnalysisEdge[], nodeId: string): string[] {
    const downstream = bfsDownstream(edges, nodeId);
    const hasOutgoing = new Set(edges.map(e => e.from));
    return nodes
        .filter(n => downstream.has(n.id) && !hasOutgoing.has(n.id))
        .map(n => n.id)
        .sort();
}
