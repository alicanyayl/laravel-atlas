import type { AnalysisResult } from '../../core/types';
import { Globe, Zap } from 'lucide-react';

interface RequestsViewProps {
    analysis: AnalysisResult;
    onSelectNode: (id: string) => void;
}

export function RequestsView({ analysis, onSelectNode }: RequestsViewProps) {
    const requestNodes = analysis.nodes.filter(n => n.type === 'request' || n.type === 'request-dynamic');

    const byHost = new Map<string, typeof requestNodes>();
    for (const node of requestNodes) {
        const host = (node.meta?.host as string) ?? 'dynamic';
        if (!byHost.has(host)) byHost.set(host, []);
        byHost.get(host)!.push(node);
    }

    const sortedHosts = [...byHost.entries()].sort(([, a], [, b]) => b.length - a.length);

    return (
        <div className="p-6 max-w-4xl mx-auto w-full space-y-5">
            <div>
                <h1 className="text-xl font-bold text-foreground mb-1">External HTTP Requests</h1>
                <p className="text-sm text-muted-foreground">{requestNodes.length} external requests across {byHost.size} hosts</p>
            </div>

            {sortedHosts.length === 0 && (
                <div className="text-center text-muted-foreground py-16 text-sm">No external requests detected.</div>
            )}

            {sortedHosts.map(([host, nodes]) => (
                <div key={host} className="bg-card border border-border rounded-xl overflow-hidden">
                    <div className="flex items-center gap-3 px-5 py-3 border-b border-border bg-muted/30">
                        <Globe size={15} className="text-primary shrink-0" />
                        <span className="font-semibold text-foreground font-mono">{host}</span>
                        <span className="ml-auto text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">{nodes.length}</span>
                    </div>
                    <div className="divide-y divide-border">
                        {nodes.map(node => (
                            <div key={node.id} className="px-5 py-3.5 flex items-start gap-3 hover:bg-muted/10 transition-colors">
                                <div className={`mt-0.5 shrink-0 ${node.type === 'request-dynamic' ? 'text-rose-500' : 'text-green-500'}`}>
                                    {node.type === 'request-dynamic' ? <Zap size={14} /> : <Globe size={14} />}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-0.5">
                                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded text-white ${node.type === 'request-dynamic' ? 'bg-rose-400' : 'bg-red-500'}`}>
                                            {String(node.meta?.method ?? 'HTTP')}
                                        </span>
                                        <span className="text-xs text-foreground font-mono truncate">{node.label}</span>
                                    </div>
                                    {node.meta?.url as string && <div className="text-[11px] text-muted-foreground font-mono truncate">{String(node.meta.url)}</div>}
                                    {node.meta?.rawExpression as string && (
                                        <div className="text-[11px] text-muted-foreground font-mono truncate mt-0.5 opacity-70">
                                            {String(node.meta.rawExpression)}
                                        </div>
                                    )}
                                    <div className="text-[11px] text-muted-foreground mt-1">
                                        {String(node.meta?.file ?? '')}{node.meta?.line ? `:${String(node.meta.line)}` : ''}
                                    </div>
                                </div>
                                <div className="flex flex-col gap-1 items-end">
                                    <span className={`text-[10px] px-1.5 py-0.5 rounded ${node.confidence === 'high' ? 'bg-green-100 text-green-700 dark:bg-green-900' : node.confidence === 'medium' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900' : 'bg-red-100 text-red-600 dark:bg-red-900'}`}>
                                        {node.confidence}
                                    </span>
                                    <button onClick={() => onSelectNode(node.id)} className="text-[11px] text-primary hover:underline">graph →</button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}
