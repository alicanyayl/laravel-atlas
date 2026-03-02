import type { AnalysisResult, AnalysisNode, NodeType } from '../../core/types';

// ── Strict Deterministic Cluster Positions ────────────────────────────────────
// x = clusterX[type], y = sortedIndex * verticalSpacing
// These must NEVER change — IDs are stable across scans.
const LAYER_ORDER: NodeType[] = [
    'middleware', 'route', 'controller', 'method', 'service',
    'model', 'table', 'event', 'request', 'request-dynamic',
    'query', 'file',
];
const LAYER_X: Record<string, number> = {
    middleware: -260,
    route: 0,
    controller: 330,
    method: 500,
    service: 660,
    model: 900,
    table: 1200,
    event: 1560,
    request: 1800,
    'request-dynamic': 1800,
    query: 1200,
    file: 2060,
};
const NODE_HEIGHT = 90;
const NODE_GAP = 20;

export function computeLayout(
    nodes: AnalysisNode[],
    existingPositions: Record<string, { x: number; y: number }>
): Record<string, { x: number; y: number }> {
    const positions: Record<string, { x: number; y: number }> = {};

    // Group nodes by type, then sort each group by id for determinism
    const groups = new Map<string, AnalysisNode[]>();
    for (const node of nodes) {
        const type = node.type;
        if (!groups.has(type)) groups.set(type, []);
        groups.get(type)!.push(node);
    }

    for (const type of LAYER_ORDER) {
        const group = groups.get(type) ?? [];
        // Sort by id for determinism
        group.sort((a, b) => a.id.localeCompare(b.id));
        const x = LAYER_X[type] ?? LAYER_X.file;
        group.forEach((node, i) => {
            // Preserve position if it was explicitly set by user
            if (existingPositions[node.id]) {
                positions[node.id] = existingPositions[node.id];
            } else if (node.position) {
                positions[node.id] = node.position;
            } else {
                const y = i * (NODE_HEIGHT + NODE_GAP);
                positions[node.id] = { x, y };
            }
        });
    }

    return positions;
}

export function toReactFlowNodes(
    result: AnalysisResult,
    selectedId: string | null,
    searchQuery: string,
    typeFilter: Set<string>,
    focusedIds?: Set<string> | null
) {
    const positions = computeLayout(
        result.nodes,
        Object.fromEntries(result.nodes.filter(n => n.position).map(n => [n.id, n.position!]))
    );

    return result.nodes
        .filter(n => typeFilter.size === 0 || typeFilter.has(n.type))
        .filter(n => !searchQuery || n.label.toLowerCase().includes(searchQuery.toLowerCase()))
        .map(node => ({
            id: node.id,
            type: 'analysisNode',
            position: positions[node.id] ?? { x: 0, y: 0 },
            data: {
                ...node,
                selected: node.id === selectedId,
                // Fade nodes outside focus set
                faded: focusedIds != null && !focusedIds.has(node.id),
            },
            selected: node.id === selectedId,
            style: focusedIds != null && !focusedIds.has(node.id)
                ? { opacity: 0.15, pointerEvents: 'none' as const }
                : undefined,
        }));
}

export function toReactFlowEdges(result: AnalysisResult, visibleNodeIds: Set<string>) {
    const EDGE_COLORS: Record<string, string> = {
        routesTo: '#3b82f6',
        calls: '#8b5cf6',
        uses: '#10b981',
        queries: '#f59e0b',
        requests: '#ef4444',
        defines: '#6b7280',
        references: '#6b7280',
        modelRelation: '#a855f7',
        injects: '#06b6d4',
        middlewareGuards: '#f97316',
        dispatches: '#ec4899',
    };

    return result.edges
        .filter(e => visibleNodeIds.has(e.from) && visibleNodeIds.has(e.to))
        .map(edge => ({
            id: edge.id,
            source: edge.from,
            target: edge.to,
            label: edge.label,
            type: 'smoothstep',
            animated: edge.type === 'requests' || edge.type === 'routesTo' || edge.type === 'dispatches',
            style: {
                stroke: EDGE_COLORS[edge.type] ?? '#6b7280',
                strokeWidth: edge.confidence === 'high' ? 2 : edge.confidence === 'medium' ? 1.5 : 1,
                strokeDasharray: edge.confidence === 'low' ? '5,5' : undefined,
                opacity: edge.confidence === 'low' ? 0.6 : 0.85,
            },
            labelStyle: { fontSize: 10, fill: '#6b7280' },
            labelBgStyle: { fill: 'transparent' },
            markerEnd: { type: 'arrowclosed' as const, width: 16, height: 16, color: EDGE_COLORS[edge.type] ?? '#6b7280' },
        }));
}
