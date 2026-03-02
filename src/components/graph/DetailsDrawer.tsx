import { useCallback, useEffect, useMemo, useState } from 'react';
import { X, FileCode, ArrowRight, ArrowLeft, ExternalLink, ChevronLeft, ChevronRight, Anchor, Leaf, Database, Zap, Shield } from 'lucide-react';
import type { AnalysisEdge, AnalysisNode, AnalysisResult } from '../../core/types';
import { fileIndex } from '../../core/files/fileIndex';
import { NODE_COLORS } from './NodeRenderer';
import { bfsUpstream, findRootRoutes, findLeaves } from '../../core/graph/pathExplorer';

interface DetailsDrawerProps {
    node: AnalysisNode;
    analysis: AnalysisResult;
    onClose: () => void;
    onNavigate?: (id: string) => void;
}

const CONFIDENCE_LABELS = { high: '🟢 High', medium: '🟡 Medium', low: '🔴 Low' };

// Primary chain for Step Navigator: ordered type priority
const CHAIN_PRIORITY: string[] = ['route', 'controller', 'method', 'service', 'model', 'table', 'request', 'request-dynamic'];

function chainScore(type: string): number {
    const idx = CHAIN_PRIORITY.indexOf(type);
    return idx === -1 ? 99 : idx;
}

/** Table Impact Panel — shown when node.type === 'table' */
function TableImpactPanel({ node, analysis }: { node: AnalysisNode; analysis: AnalysisResult }) {

    // All nodes that can reach this table (upstream BFS)
    const upstream = useMemo(() => bfsUpstream(analysis.edges, node.id, 8), [analysis.edges, node.id]);

    const affectedRoutes = analysis.nodes.filter(n => n.type === 'route' && upstream.has(n.id));
    const affectedControllers = analysis.nodes.filter(n => n.type === 'controller' && upstream.has(n.id));
    const affectedMethods = analysis.nodes.filter(n => n.type === 'method' && upstream.has(n.id));
    const affectedServices = analysis.nodes.filter(n => n.type === 'service' && upstream.has(n.id));

    const total = affectedRoutes.length + affectedControllers.length + affectedMethods.length;
    const impactScore: 'High' | 'Medium' | 'Low' =
        total >= 8 ? 'High' : total >= 3 ? 'Medium' : 'Low';
    const impactColor = impactScore === 'High' ? 'text-red-500 bg-red-500/10' : impactScore === 'Medium' ? 'text-amber-500 bg-amber-500/10' : 'text-green-500 bg-green-500/10';

    return (
        <section className="rounded-xl border border-border overflow-hidden">
            <div className="flex items-center justify-between px-3 py-2 bg-muted/50 border-b border-border">
                <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <Database size={12} className="text-amber-500" /> Table Impact
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${impactColor}`}>
                    {impactScore}
                </span>
            </div>
            <div className="p-3 space-y-2 text-xs">
                <ImpactRow icon={<Anchor size={11} className="text-blue-500" />} label="Routes" items={affectedRoutes.map(n => n.label)} />
                <ImpactRow icon={<Zap size={11} className="text-purple-500" />} label="Controllers" items={affectedControllers.map(n => n.label)} />
                <ImpactRow icon={<FileCode size={11} className="text-green-500" />} label="Methods" items={affectedMethods.map(n => n.label)} />
                {affectedServices.length > 0 && (
                    <ImpactRow icon={<Shield size={11} className="text-cyan-500" />} label="Services" items={affectedServices.map(n => n.label)} />
                )}
            </div>
        </section>
    );
}

function ImpactRow({ icon, label, items }: { icon: React.ReactNode; label: string; items: string[] }) {
    const [open, setOpen] = useState(false);
    if (items.length === 0) return null;
    return (
        <div>
            <button
                onClick={() => setOpen(o => !o)}
                className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors w-full"
            >
                {icon}
                <span className="font-medium">{label}:</span>
                <span className="text-foreground font-bold">{items.length}</span>
                <ChevronRight size={10} className={`ml-auto transition-transform ${open ? 'rotate-90' : ''}`} />
            </button>
            {open && (
                <div className="mt-1 ml-4 space-y-0.5">
                    {items.slice(0, 6).map((item, i) => (
                        <div key={i} className="truncate text-foreground">{item}</div>
                    ))}
                    {items.length > 6 && <div className="text-muted-foreground">+{items.length - 6} more</div>}
                </div>
            )}
        </div>
    );
}

/** SoftDeletes / GlobalScope badges for model nodes */
function ModelBadges({ node }: { node: AnalysisNode }) {
    const sd = node.meta?.softDeletes as boolean | undefined;
    const gs = node.meta?.hasGlobalScopes as boolean | undefined;
    if (!sd && !gs) return null;
    return (
        <div className="flex flex-wrap gap-1 mt-1">
            {sd && (
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                    SoftDeletes
                </span>
            )}
            {gs && (
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/30">
                    Global Scopes ⚠️
                </span>
            )}
        </div>
    );
}

export function DetailsDrawer({ node, analysis, onClose, onNavigate }: DetailsDrawerProps) {
    const colors = NODE_COLORS[node.type] ?? NODE_COLORS['route'];
    const [, setHistoryStack] = useState<string[]>([node.id]);
    const [historyIdx, setHistoryIdx] = useState(0);

    // Track navigation history
    useEffect(() => {
        setHistoryStack(prev => {
            const trimmed = prev.slice(0, historyIdx + 1);
            if (trimmed[trimmed.length - 1] === node.id) return prev;
            return [...trimmed, node.id];
        });
        setHistoryIdx(prev => prev + 1);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [node.id]);

    const inEdges: AnalysisEdge[] = analysis.edges.filter(e => e.to === node.id);
    const outEdges: AnalysisEdge[] = analysis.edges.filter(e => e.from === node.id);
    const nodeMap = useMemo(() => new Map(analysis.nodes.map(n => [n.id, n])), [analysis.nodes]);

    // Step Navigator: find the primary next/prev node in chain priority
    const prevChainNode = useMemo(() => {
        const candidates = inEdges.map(e => nodeMap.get(e.from)).filter(Boolean) as AnalysisNode[];
        return candidates.sort((a, b) => chainScore(a.type) - chainScore(b.type))[0] ?? null;
    }, [inEdges, nodeMap]);

    const nextChainNode = useMemo(() => {
        const candidates = outEdges.map(e => nodeMap.get(e.to)).filter(Boolean) as AnalysisNode[];
        return candidates.sort((a, b) => chainScore(a.type) - chainScore(b.type))[0] ?? null;
    }, [outEdges, nodeMap]);

    const rootRoutes = useMemo(() => findRootRoutes(analysis.nodes, analysis.edges, node.id), [analysis, node.id]);
    const leaves = useMemo(() => findLeaves(analysis.nodes, analysis.edges, node.id), [analysis, node.id]);

    const navigate = useCallback((id: string) => {
        onNavigate?.(id);
    }, [onNavigate]);

    // Keyboard ← → navigation
    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
            if (e.key === 'ArrowLeft' && prevChainNode) navigate(prevChainNode.id);
            if (e.key === 'ArrowRight' && nextChainNode) navigate(nextChainNode.id);
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', handler);
        return () => document.removeEventListener('keydown', handler);
    }, [prevChainNode, nextChainNode, navigate, onClose]);

    const file = node.meta?.file as string | undefined;
    const line = node.meta?.line as number | undefined;
    const snippet = file && line ? fileIndex.getSnippetByLine(file, line, 4) : null;
    const relations = node.meta?.relations as Array<{ type: string; relatedModel: string; confidence: unknown }> | undefined;

    return (
        <div className="w-[380px] min-w-[280px] border-l border-border bg-background flex flex-col h-full overflow-y-auto">
            {/* Header */}
            <div className={`flex items-start gap-3 px-4 py-4 border-b border-border ${colors.bg}`}>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded text-white ${colors.badge}`}>
                            {node.type.toUpperCase()}
                        </span>
                        <span className="text-xs text-muted-foreground">{CONFIDENCE_LABELS[node.confidence]}</span>
                    </div>
                    <h2 className={`text-sm font-bold break-words leading-snug ${colors.text}`}>{node.label}</h2>
                    <ModelBadges node={node} />
                </div>
                <button onClick={onClose} className="p-1 rounded hover:bg-destructive/10 hover:text-destructive transition-colors mt-0.5">
                    <X size={16} />
                </button>
            </div>

            {/* Step Navigator */}
            <div className="px-3 py-2 border-b border-border bg-muted/30 flex flex-col gap-1.5">
                <div className="flex items-center gap-1">
                    <button
                        disabled={!prevChainNode}
                        onClick={() => prevChainNode && navigate(prevChainNode.id)}
                        title={prevChainNode ? `← ${prevChainNode.label}` : 'No previous step'}
                        className="flex items-center gap-1 px-2 py-1 rounded text-xs font-medium border border-border disabled:opacity-30 hover:bg-muted transition-colors flex-1 justify-center"
                    >
                        <ChevronLeft size={12} /> Prev
                    </button>
                    <button
                        disabled={!nextChainNode}
                        onClick={() => nextChainNode && navigate(nextChainNode.id)}
                        title={nextChainNode ? `${nextChainNode.label} →` : 'No next step'}
                        className="flex items-center gap-1 px-2 py-1 rounded text-xs font-medium border border-border disabled:opacity-30 hover:bg-muted transition-colors flex-1 justify-center"
                    >
                        Next <ChevronRight size={12} />
                    </button>
                </div>
                <div className="flex items-center gap-1">
                    <button
                        disabled={rootRoutes.length === 0}
                        onClick={() => rootRoutes.length > 0 && navigate(rootRoutes[0])}
                        title="Jump to root route"
                        className="flex items-center gap-1 px-2 py-1 rounded text-[11px] border border-border disabled:opacity-30 hover:bg-muted transition-colors flex-1 justify-center"
                    >
                        <Anchor size={11} /> Root Route
                    </button>
                    <button
                        disabled={leaves.length === 0}
                        onClick={() => leaves.length > 0 && navigate(leaves[0])}
                        title="Jump to leaf node"
                        className="flex items-center gap-1 px-2 py-1 rounded text-[11px] border border-border disabled:opacity-30 hover:bg-muted transition-colors flex-1 justify-center"
                    >
                        <Leaf size={11} /> Leaf
                    </button>
                </div>
                <p className="text-[10px] text-muted-foreground text-center">← → keys to navigate</p>
            </div>

            <div className="flex-1 p-4 space-y-5">
                {/* Table Impact panel */}
                {node.type === 'table' && <TableImpactPanel node={node} analysis={analysis} />}

                {/* Meta */}
                <section>
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Properties</h3>
                    <div className="space-y-1.5">
                        {Object.entries(node.meta as Record<string, unknown>).map(([k, v]) => {
                            if (v === null || v === undefined || k === 'position' || k === 'relations') return null;
                            const display: string = Array.isArray(v) ? (v as string[]).join(', ') : String(v);
                            return (
                                <div key={k} className="flex gap-2 text-xs">
                                    <span className="text-muted-foreground shrink-0 w-24 capitalize">{k}:</span>
                                    <span className="text-foreground break-all font-mono">{display}</span>
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* Eloquent Relations */}
                {relations && relations.length > 0 && (
                    <section>
                        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                            Relations ({relations.length})
                        </h3>
                        <div className="space-y-1">
                            {relations.map((rel, i) => (
                                <div key={i} className="flex items-center gap-2 text-xs">
                                    <span className="bg-purple-500/15 text-purple-600 dark:text-purple-400 px-1.5 py-0.5 rounded text-[9px] font-bold">{rel.type}</span>
                                    <span className="text-foreground font-mono">{rel.relatedModel}</span>
                                    <span className="text-muted-foreground ml-auto">{String(rel.confidence ?? '')}</span>
                                </div>
                            ))}
                        </div>
                    </section>
                )}
                {inEdges.length > 0 as any && (
                    <section>
                        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                            <ArrowLeft size={11} className="inline mr-1" />
                            Incoming ({inEdges.length})
                        </h3>
                        <div className="space-y-1.5">
                            {inEdges.slice(0, 8).map(edge => {
                                const src = nodeMap.get(edge.from);
                                if (!src) return null;
                                const srcColors = NODE_COLORS[src.type] ?? NODE_COLORS['route']
                                return (
                                    <button
                                        key={edge.id}
                                        onClick={() => navigate(src.id)}
                                        className="flex items-center gap-2 text-xs hover:bg-muted/60 rounded px-1 py-0.5 transition-colors w-full text-left"
                                    >
                                        <span className={`inline-block px-1 py-0.5 rounded text-[9px] font-bold text-white ${srcColors.badge}`}>
                                            {src.type.toUpperCase()}
                                        </span>
                                        <span className="truncate text-foreground flex-1">{src.label}</span>
                                        <span className="text-muted-foreground shrink-0 italic">{String(edge.label ?? '')}</span>
                                    </button>
                                );
                            })}
                            {inEdges.length > 8 && <span className="text-xs text-muted-foreground">+{inEdges.length - 8} more</span>}
                        </div>
                    </section>
                )}

                {outEdges.length > 0 && (
                    <section>
                        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                            <ArrowRight size={11} className="inline mr-1" />
                            Outgoing ({outEdges.length})
                        </h3>
                        <div className="space-y-1.5">
                            {outEdges.slice(0, 8).map(edge => {
                                const tgt = nodeMap.get(edge.to);
                                if (!tgt) return null;
                                const tgtColors = NODE_COLORS[tgt.type] ?? NODE_COLORS['route'];
                                return (
                                    <button
                                        key={edge.id}
                                        onClick={() => navigate(tgt.id)}
                                        className="flex items-center gap-2 text-xs hover:bg-muted/60 rounded px-1 py-0.5 transition-colors w-full text-left"
                                    >
                                        <span className="text-muted-foreground shrink-0 italic">{String(edge.label ?? '')}</span>
                                        <span className={`inline-block px-1 py-0.5 rounded text-[9px] font-bold text-white ${tgtColors.badge}`}>
                                            {tgt.type.toUpperCase()}
                                        </span>
                                        <span className="truncate text-foreground flex-1">{tgt.label}</span>
                                    </button>
                                );
                            })}
                            {outEdges.length > 8 && <span className="text-xs text-muted-foreground">+{outEdges.length - 8} more</span>}
                        </div>
                    </section>
                )}

                {/* Code Snippet */}
                {file && (
                    <section>
                        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                            <FileCode size={11} className="inline mr-1" />
                            Source
                        </h3>
                        <div className="text-xs text-muted-foreground mb-2 font-mono break-all">{file}{line ? `:${line}` : ''}</div>

                        {snippet ? (
                            <div className="rounded-lg overflow-auto border border-border bg-muted/50 text-[11px] font-mono">
                                {snippet.snippet.split('\n').map((ln, i) => {
                                    const lineNum = snippet.startLine + i;
                                    const isHighlighted = lineNum === snippet.highlightedLine;
                                    return (
                                        <div key={i} className={`flex ${isHighlighted ? 'bg-primary/10 border-l-2 border-primary' : ''}`}>
                                            <span className="px-2 py-0.5 text-muted-foreground select-none shrink-0 w-8 text-right">{lineNum}</span>
                                            <span className="px-2 py-0.5 text-foreground whitespace-pre">{ln}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="text-xs text-muted-foreground italic">
                                Load the project folder to see code preview
                            </div>
                        )}
                    </section>
                )}

                {/* External URL */}
                {(node.type === 'request' || node.type === 'request-dynamic') && node.meta?.url && (
                    <section>
                        <a
                            href={node.meta.url as string}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline"
                        >
                            <ExternalLink size={12} />
                            Open URL
                        </a>
                    </section>
                )}
            </div>
        </div>
    );
}
