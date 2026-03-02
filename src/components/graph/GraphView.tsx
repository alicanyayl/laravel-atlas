import { useCallback, useMemo, useState } from 'react';
import {
    ReactFlow, Background, Controls, MiniMap,
    useNodesState, useEdgesState,
    type NodeMouseHandler,
    BackgroundVariant,
    type Node,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import type { AnalysisResult, NodeType } from '../../core/types';
import { toReactFlowNodes, toReactFlowEdges } from './graphLayout';
import { AnalysisNodeRenderer, NODE_COLORS } from './NodeRenderer';
import { DetailsDrawer } from './DetailsDrawer';
import { Filter, X, Layers, Flame } from 'lucide-react';
import { bfsUpstream, bfsDownstream, bfsNeighbors } from '../../core/graph/pathExplorer';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const nodeTypes = { analysisNode: AnalysisNodeRenderer } as any;

type FocusMode = 'full' | 'focus' | 'upstream' | 'downstream';

const ALL_TYPES: NodeType[] = [
    'route', 'controller', 'method', 'service', 'model', 'table',
    'request', 'request-dynamic', 'middleware', 'event',
];

interface GraphViewProps {
    analysis: AnalysisResult;
    selectedNodeId: string | null;
    onSelectNode: (id: string | null) => void;
    searchQuery: string;
    typeFilter: Set<string>;
    onTypeFilterChange: (t: Set<string>) => void;
}

export function GraphView({ analysis, selectedNodeId, onSelectNode, searchQuery, typeFilter, onTypeFilterChange }: GraphViewProps) {
    const [showFilters, setShowFilters] = useState(false);
    const [focusMode, setFocusMode] = useState<FocusMode>('full');
    const [heatmap, setHeatmap] = useState(false);

    // Compute focused IDs based on mode + selected node
    const focusedIds = useMemo<Set<string> | null>(() => {
        if (focusMode === 'full' || !selectedNodeId) return null;
        if (focusMode === 'focus') return bfsNeighbors(analysis.edges, selectedNodeId);
        if (focusMode === 'upstream') return bfsUpstream(analysis.edges, selectedNodeId, 6);
        if (focusMode === 'downstream') return bfsDownstream(analysis.edges, selectedNodeId, 6);
        return null;
    }, [focusMode, selectedNodeId, analysis.edges]);

    // Heatmap: incoming edge count per node
    const incomingCount = useMemo(() => {
        if (!heatmap) return null;
        const counts = new Map<string, number>();
        for (const edge of analysis.edges) {
            counts.set(edge.to, (counts.get(edge.to) ?? 0) + 1);
        }
        return counts;
    }, [heatmap, analysis.edges]);

    const rfNodes = useMemo(() => {
        const base = toReactFlowNodes(analysis, selectedNodeId, searchQuery, typeFilter, focusedIds);
        if (!incomingCount) return base;
        // Apply heatmap intensity onto node data
        return base.map(n => {
            const count = incomingCount.get(n.id) ?? 0;
            // Limit max heat factor to 15 to allow better gradient spread
            const intensity = Math.min(count / 15, 1); // 0–1
            return {
                ...n,
                data: {
                    ...n.data,
                    heatIntensity: intensity,
                    heatCount: count,
                },
                style: {
                    ...n.style,
                    zIndex: Math.round(intensity * 100) + 10, // Bring hot nodes to front
                },
            };
        });
    }, [analysis, selectedNodeId, searchQuery, typeFilter, focusedIds, incomingCount]) as Node[];

    const visibleIds = useMemo(() => new Set(rfNodes.map(n => n.id)), [rfNodes]);

    const rfEdges = useMemo(() => {
        const base = toReactFlowEdges(analysis, visibleIds);
        if (!focusedIds) return base;
        // Fade edges between non-focused nodes
        return base.map(e => ({
            ...e,
            style: {
                ...e.style,
                opacity: focusedIds.has(e.source) && focusedIds.has(e.target) ? 0.9 : 0.08,
            },
        }));
    }, [analysis, visibleIds, focusedIds]);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [, , onNodesChange] = useNodesState(rfNodes as any);
    const [, , onEdgesChange] = useEdgesState(rfEdges);

    const handleNodeClick: NodeMouseHandler = useCallback((_, node) => {
        onSelectNode(node.id === selectedNodeId ? null : node.id);
    }, [onSelectNode, selectedNodeId]);

    const selectedNode = analysis.nodes.find(n => n.id === selectedNodeId) ?? null;

    const toggleType = (type: string) => {
        const next = new Set(typeFilter);
        if (next.has(type)) next.delete(type); else next.add(type);
        onTypeFilterChange(next);
    };

    const focusModes: { id: FocusMode; label: string }[] = [
        { id: 'full', label: 'Full' },
        { id: 'focus', label: 'Focus' },
        { id: 'upstream', label: 'Upstream' },
        { id: 'downstream', label: 'Downstream' },
    ];

    return (
        <div className="flex flex-1 overflow-hidden relative">
            {/* Filter panel */}
            <div className={`absolute top-3 left-3 z-20 transition-all ${showFilters ? 'w-52' : 'w-auto'}`}>
                <button
                    onClick={() => setShowFilters(s => !s)}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg bg-background/90 border border-border text-sm font-medium shadow-sm backdrop-blur-sm hover:bg-muted transition-colors"
                >
                    <Filter size={14} />
                    {typeFilter.size > 0 ? `Filter (${typeFilter.size})` : 'Filter Types'}
                    {showFilters && <X size={13} className="ml-1" />}
                </button>

                {showFilters && (
                    <div className="mt-2 bg-background/95 backdrop-blur-sm border border-border rounded-xl shadow-lg p-3 space-y-1.5">
                        {ALL_TYPES.map(type => {
                            const colors = NODE_COLORS[type] ?? NODE_COLORS['route'];
                            const active = !typeFilter.has(type);
                            return (
                                <label key={type} className="flex items-center gap-2.5 cursor-pointer text-sm py-0.5 group">
                                    <input
                                        type="checkbox"
                                        checked={active}
                                        onChange={() => toggleType(type)}
                                        className="rounded accent-primary"
                                    />
                                    <span className={`w-2 h-2 rounded-full ${colors.badge}`} />
                                    <span className="text-foreground capitalize group-hover:text-primary transition-colors">
                                        {type.replace('-', ' ')}
                                    </span>
                                </label>
                            );
                        })}
                        {typeFilter.size > 0 && (
                            <button onClick={() => onTypeFilterChange(new Set())} className="text-xs text-muted-foreground hover:text-destructive mt-1 transition-colors">
                                Clear filters
                            </button>
                        )}
                    </div>
                )}
            </div>

            {/* Focus Mode and Heatmap controls */}
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
                {/* Focus mode */}
                <div className="flex items-center gap-1 bg-background/90 border border-border rounded-lg px-1.5 py-1 shadow-sm backdrop-blur-sm">
                    <Layers size={12} className="text-muted-foreground mr-1" />
                    {focusModes.map(m => (
                        <button
                            key={m.id}
                            onClick={() => setFocusMode(m.id)}
                            disabled={m.id !== 'full' && !selectedNodeId}
                            className={`px-2.5 py-1 rounded text-xs font-medium transition-colors
                                ${focusMode === m.id
                                    ? 'bg-primary text-primary-foreground'
                                    : 'text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30 disabled:cursor-not-allowed'
                                }`}
                        >
                            {m.label}
                        </button>
                    ))}
                </div>

                {/* Heatmap toggle */}
                <button
                    onClick={() => setHeatmap(h => !h)}
                    title="Usage Heatmap"
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium shadow-sm backdrop-blur-sm transition-colors
                        ${heatmap
                            ? 'bg-red-500/20 border-red-500/50 text-red-600 dark:text-red-400'
                            : 'bg-background/90 border-border text-muted-foreground hover:text-foreground hover:bg-muted'
                        }`}
                >
                    <Flame size={13} />
                    Heatmap
                </button>
            </div>

            {/* React Flow canvas */}
            <div className="flex-1 h-full">
                <ReactFlow
                    nodes={rfNodes}
                    edges={rfEdges}
                    onNodesChange={onNodesChange}
                    onEdgesChange={onEdgesChange}
                    onNodeClick={handleNodeClick}
                    onPaneClick={() => onSelectNode(null)}
                    nodeTypes={nodeTypes}
                    fitView
                    fitViewOptions={{ padding: 0.1, maxZoom: 1 }}
                    minZoom={0.1}
                    maxZoom={2}
                    defaultEdgeOptions={{ type: 'smoothstep' }}
                >
                    <Background variant={BackgroundVariant.Dots} gap={20} size={1} className="!bg-background" />
                    <Controls className="!bg-background !border-border" />
                    <MiniMap
                        className="!bg-background !border-border"
                        nodeColor={(n) => {
                            const type = (n.data as { type: NodeType }).type;
                            return NODE_COLORS[type]?.badge.replace('bg-', '#') ?? '#888';
                        }}
                    />
                </ReactFlow>
            </div>

            {/* Details Drawer */}
            {selectedNode && (
                <DetailsDrawer
                    node={selectedNode}
                    analysis={analysis}
                    onClose={() => onSelectNode(null)}
                    onNavigate={(id) => onSelectNode(id)}
                />
            )}
        </div>
    );
}
