import { useState } from 'react';
import type { AnalysisResult } from '../../core/types';
import { Search, Database, ChevronDown, ChevronRight } from 'lucide-react';

interface TablesViewProps {
    analysis: AnalysisResult;
    onSelectNode: (id: string) => void;
}

export function TablesView({ analysis, onSelectNode }: TablesViewProps) {
    const [search, setSearch] = useState('');
    const [expanded, setExpanded] = useState<string | null>(null);

    const tableNodes = analysis.nodes
        .filter(n => n.type === 'table')
        .filter(n => !search || n.label.toLowerCase().includes(search.toLowerCase()));

    // For each table, count all edges pointing to it
    const edgeCounts = new Map<string, number>();
    const edgeReferrers = new Map<string, string[]>();
    for (const edge of analysis.edges) {
        if (analysis.nodes.find(n => n.id === edge.to && n.type === 'table')) {
            edgeCounts.set(edge.to, (edgeCounts.get(edge.to) ?? 0) + 1);
            const refs = edgeReferrers.get(edge.to) ?? [];
            const src = analysis.nodes.find(n => n.id === edge.from);
            if (src) refs.push(src.label);
            edgeReferrers.set(edge.to, refs);
        }
    }

    const sorted = [...tableNodes].sort((a, b) => (edgeCounts.get(b.id) ?? 0) - (edgeCounts.get(a.id) ?? 0));

    return (
        <div className="p-6 max-w-4xl mx-auto w-full space-y-5">
            <div>
                <h1 className="text-xl font-bold text-foreground mb-1">Database Tables</h1>
                <p className="text-sm text-muted-foreground">{sorted.length} tables discovered across the project</p>
            </div>

            <div className="relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                    className="w-full max-w-sm pl-9 pr-3 py-2 text-sm border border-border rounded-lg bg-muted/50 focus:outline-none focus:ring-2 focus:ring-ring"
                    placeholder="Filter tables…"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                />
            </div>

            <div className="space-y-2">
                {sorted.map(node => {
                    const count = edgeCounts.get(node.id) ?? 0;
                    const referrers = edgeReferrers.get(node.id) ?? [];
                    const isOpen = expanded === node.id;

                    return (
                        <div key={node.id} className="bg-card border border-border rounded-xl overflow-hidden">
                            <button
                                className="w-full flex items-center gap-3 px-5 py-4 text-left hover:bg-muted/30 transition-colors"
                                onClick={() => setExpanded(isOpen ? null : node.id)}
                            >
                                <Database size={16} className="text-amber-500 shrink-0" />
                                <span className="font-semibold text-foreground flex-1 font-mono">{node.label}</span>
                                <div className="flex items-center gap-3">
                                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${count > 5 ? 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300' : count > 2 ? 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300' : 'bg-muted text-muted-foreground'}`}>
                                        {count} refs
                                    </span>
                                    <span className={`text-xs px-2 py-0.5 rounded-full ${node.confidence === 'high' ? 'bg-green-100 text-green-700 dark:bg-green-900' : node.confidence === 'medium' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900' : 'bg-red-100 text-red-700 dark:bg-red-900'}`}>
                                        {node.confidence}
                                    </span>
                                    <span className="text-muted-foreground">{isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}</span>
                                </div>
                            </button>

                            {isOpen && (
                                <div className="border-t border-border px-5 py-4 space-y-3 bg-muted/20">
                                    <div className="text-xs text-muted-foreground">
                                        Source: <span className="font-mono">{node.meta?.file as string ?? 'unknown'}</span>
                                        {' · '}Method: <span className="font-mono">{node.meta?.method as string ?? 'unknown'}</span>
                                    </div>
                                    {referrers.length > 0 && (
                                        <div>
                                            <div className="text-xs font-semibold text-muted-foreground mb-1.5">Referenced by:</div>
                                            <div className="flex flex-wrap gap-1.5">
                                                {[...new Set(referrers)].slice(0, 10).map(r => (
                                                    <span key={r} className="text-[11px] bg-muted px-2 py-0.5 rounded font-mono">{r}</span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    <button
                                        onClick={() => onSelectNode(node.id)}
                                        className="text-xs text-primary hover:underline font-medium"
                                    >
                                        Open in graph →
                                    </button>
                                </div>
                            )}
                        </div>
                    );
                })}
                {sorted.length === 0 && (
                    <div className="text-center text-muted-foreground py-16 text-sm">No tables found matching your filter.</div>
                )}
            </div>
        </div>
    );
}
