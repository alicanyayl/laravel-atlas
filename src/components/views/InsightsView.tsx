import { useMemo } from 'react';
import type { AnalysisResult } from '../../core/types';
import { computeInsights } from '../../core/insights/insightsEngine';
import { BarChart2, AlertTriangle, Ghost, Flame, Globe, Trophy, Shield, Skull } from 'lucide-react';

interface InsightsViewProps {
    analysis: AnalysisResult;
    onSelectNode: (id: string) => void;
}

function SectionCard({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
    return (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="flex items-center gap-2.5 px-5 py-3.5 border-b border-border bg-muted/20">
                {icon}
                <h2 className="font-semibold text-foreground text-sm">{title}</h2>
            </div>
            <div className="p-4">{children}</div>
        </div>
    );
}

export function InsightsView({ analysis, onSelectNode }: InsightsViewProps) {
    const insights = useMemo(() => computeInsights(analysis), [analysis]);

    // === Security Surface ===
    const routeNodes = analysis.nodes.filter(n => n.type === 'route');
    const routesWithoutAuth = routeNodes.filter(n => {
        const mw = n.meta?.middleware as string[] | undefined;
        return !Array.isArray(mw) || !mw.some(m => m.includes('auth') || m.includes('sanctum') || m.includes('jwt'));
    });
    const dynamicRequests = analysis.nodes.filter(n => n.type === 'request-dynamic');
    const rawSqlEdges = analysis.edges.filter(e => e.meta?.rawSQL === true);
    const securityScore = routeNodes.length > 0
        ? Math.round(((routeNodes.length - routesWithoutAuth.length) / routeNodes.length) * 100)
        : 100;

    // === Legacy Smells ===
    // Fat controllers (>= 8 outgoing 'calls' edges)
    const controllerMethodCount = new Map<string, number>();
    for (const edge of analysis.edges) {
        if (edge.type === 'calls') {
            controllerMethodCount.set(edge.from, (controllerMethodCount.get(edge.from) ?? 0) + 1);
        }
    }
    const fatControllers = analysis.nodes.filter(n =>
        n.type === 'controller' && (controllerMethodCount.get(n.id) ?? 0) >= 8
    ).map(n => ({ label: n.label, methods: controllerMethodCount.get(n.id) ?? 0, id: n.id }));

    // God services (lineCount > 300 or > 20 methods in meta)
    const godServices = analysis.nodes.filter(n => {
        if (n.type !== 'service') return false;
        const lc = n.meta?.lineCount as number | undefined;
        const methods = n.meta?.methods as string[] | undefined;
        return (lc && lc > 300) || (Array.isArray(methods) && methods.length > 20);
    }).map(n => ({
        label: n.label,
        lineCount: n.meta?.lineCount as number ?? 0,
        methodCount: (n.meta?.methods as string[] ?? []).length,
        id: n.id,
    }));

    // Heavy DB::table usage (raw SQL hotspots already in insights)
    const rawSqlHeavyFiles = insights.rawSQLHotspots.filter(h => h.count >= 3);

    return (
        <div className="p-6 max-w-5xl mx-auto w-full space-y-6">
            <div>
                <h1 className="text-xl font-bold text-foreground mb-1">Project Insights</h1>
                <p className="text-sm text-muted-foreground">Static analysis findings and architectural observations</p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                    { label: 'Routes', val: analysis.stats.routes, color: 'text-blue-600' },
                    { label: 'Tables', val: analysis.stats.tables, color: 'text-amber-600' },
                    { label: 'Models', val: analysis.stats.models, color: 'text-emerald-600' },
                    { label: 'Edges', val: analysis.stats.edges, color: 'text-violet-600' },
                ].map(({ label, val, color }) => (
                    <div key={label} className="bg-card border border-border rounded-xl p-4 text-center">
                        <div className={`text-3xl font-bold ${color}`}>{val}</div>
                        <div className="text-xs text-muted-foreground mt-1">{label}</div>
                    </div>
                ))}
            </div>

            {/* ─── Security Surface Analyzer ─── */}
            <SectionCard icon={<Shield size={15} className="text-red-500" />} title="Security Surface">
                <div className="grid grid-cols-3 gap-4 mb-4">
                    <StatPill label="Auth Coverage" value={`${securityScore}%`} color={securityScore >= 70 ? 'green' : securityScore >= 40 ? 'amber' : 'red'} />
                    <StatPill label="Unprotected Routes" value={routesWithoutAuth.length} color={routesWithoutAuth.length === 0 ? 'green' : 'red'} />
                    <StatPill label="Dynamic URLs" value={dynamicRequests.length} color={dynamicRequests.length === 0 ? 'green' : 'amber'} />
                </div>
                {routesWithoutAuth.length > 0 && (
                    <div className="space-y-1.5">
                        <div className="text-xs font-semibold text-muted-foreground mb-2">Unprotected routes:</div>
                        {routesWithoutAuth.slice(0, 10).map(n => (
                            <button
                                key={n.id}
                                onClick={() => onSelectNode(n.id)}
                                className="flex items-center gap-2 text-xs hover:bg-muted/60 rounded px-2 py-1 transition-colors w-full text-left"
                            >
                                <span className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />
                                <span className="font-mono text-foreground truncate">{n.label}</span>
                            </button>
                        ))}
                        {routesWithoutAuth.length > 10 && (
                            <span className="text-xs text-muted-foreground">+{routesWithoutAuth.length - 10} more</span>
                        )}
                    </div>
                )}
                {rawSqlEdges.length > 0 && (
                    <div className="mt-3 flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400 bg-amber-500/10 rounded-lg px-3 py-2">
                        <AlertTriangle size={12} /> {rawSqlEdges.length} raw SQL edges — potential injection risk
                    </div>
                )}
            </SectionCard>

            {/* ─── Legacy Smell Detection ─── */}
            {(fatControllers.length > 0 || godServices.length > 0 || rawSqlHeavyFiles.length > 0) && (
                <SectionCard icon={<Skull size={15} className="text-amber-500" />} title="Legacy Risk Zones">
                    <div className="space-y-3">
                        {fatControllers.map(c => (
                            <LegacySmell
                                key={c.id} type="Fat Controller"
                                label={c.label} detail={`${c.methods} methods`}
                                onClick={() => onSelectNode(c.id)}
                            />
                        ))}
                        {godServices.map(s => (
                            <LegacySmell
                                key={s.id} type="God Service"
                                label={s.label}
                                detail={s.lineCount > 0 ? `${s.lineCount} lines` : `${s.methodCount} methods`}
                                onClick={() => onSelectNode(s.id)}
                            />
                        ))}
                        {rawSqlHeavyFiles.map(f => (
                            <LegacySmell
                                key={f.file} type="Raw SQL Heavy"
                                label={f.file}
                                detail={`${f.count} raw SQL calls`}
                            />
                        ))}
                    </div>
                </SectionCard>
            )}

            {/* Top Tables */}
            <SectionCard icon={<Trophy size={15} className="text-amber-500" />} title="Top 10 Most Referenced Tables">
                {insights.topTables.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No table references found.</p>
                ) : (
                    <div className="space-y-2">
                        {insights.topTables.map((t, i) => (
                            <div key={t.tableName} className="flex items-center gap-3">
                                <span className="text-xs w-5 text-muted-foreground font-bold text-right">{i + 1}</span>
                                <div className="flex-1">
                                    <div className="flex items-center justify-between mb-0.5">
                                        <button
                                            onClick={() => t.nodeIds[0] && onSelectNode(t.nodeIds[0])}
                                            className="text-sm font-mono font-semibold text-foreground hover:text-primary transition-colors"
                                        >
                                            {t.tableName}
                                        </button>
                                        <span className="text-xs text-muted-foreground font-medium">{t.referenceCount} refs</span>
                                    </div>
                                    <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                                        <div
                                            className="h-full bg-amber-500 rounded-full"
                                            style={{ width: `${Math.min(100, (t.referenceCount / (insights.topTables[0]?.referenceCount || 1)) * 100)}%` }}
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </SectionCard>

            {/* Orphan Controllers */}
            <SectionCard icon={<AlertTriangle size={15} className="text-orange-500" />} title="Orphan Controllers / Methods (Not Routed)">
                {insights.orphanControllers.length === 0 ? (
                    <p className="text-sm text-green-600 dark:text-green-400">✓ All controller methods are reachable via routes.</p>
                ) : (
                    <div className="space-y-3">
                        {insights.orphanControllers.map(ctrl => (
                            <div key={ctrl.controllerFqcn} className="border border-orange-200 dark:border-orange-900 rounded-lg p-3 bg-orange-50/50 dark:bg-orange-950/30">
                                <div className="text-sm font-semibold text-foreground mb-1">{ctrl.className}</div>
                                <div className="text-[11px] text-muted-foreground font-mono mb-2">{ctrl.file}</div>
                                <div className="text-xs text-muted-foreground mb-1 font-medium">Unrouted methods:</div>
                                <div className="flex flex-wrap gap-1.5">
                                    {ctrl.orphanMethods.map(m => (
                                        <span key={m} className="text-[11px] px-2 py-0.5 rounded bg-orange-100 dark:bg-orange-900 text-orange-800 dark:text-orange-200 font-mono">{m}</span>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </SectionCard>

            {/* Dead Models */}
            <SectionCard icon={<Ghost size={15} className="text-purple-500" />} title="Dead Models (Never Referenced)">
                {insights.deadModels.length === 0 ? (
                    <p className="text-sm text-green-600 dark:text-green-400">✓ All models are referenced in the codebase.</p>
                ) : (
                    <div className="space-y-2">
                        {insights.deadModels.map(model => (
                            <div key={model.modelFqcn} className="flex items-center gap-3 border border-purple-200 dark:border-purple-900 rounded-lg px-3 py-2.5 bg-purple-50/50 dark:bg-purple-950/30">
                                <Ghost size={14} className="text-purple-500 shrink-0" />
                                <div className="flex-1 min-w-0">
                                    <div className="text-sm font-semibold text-foreground">{model.className}</div>
                                    <div className="text-[11px] font-mono text-muted-foreground truncate">{model.file}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </SectionCard>

            {/* Raw SQL Hotspots */}
            {insights.rawSQLHotspots.length > 0 && (
                <SectionCard icon={<Flame size={15} className="text-red-500" />} title="Suspicious Raw SQL Hotspots">
                    <div className="space-y-2">
                        {insights.rawSQLHotspots.map(spot => (
                            <div key={spot.file} className="flex items-center gap-3 text-sm">
                                <Flame size={13} className="text-red-500 shrink-0" />
                                <span className="font-mono text-foreground flex-1 truncate">{spot.file}</span>
                                <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 font-medium shrink-0">
                                    {spot.count} raw SQL
                                </span>
                            </div>
                        ))}
                    </div>
                </SectionCard>
            )}

            {/* External Requests by Host */}
            {insights.requestsByHost.length > 0 && (
                <SectionCard icon={<Globe size={15} className="text-blue-500" />} title="External Endpoints by Host">
                    <div className="space-y-2">
                        {insights.requestsByHost.map(group => (
                            <div key={group.host} className="flex items-center gap-3">
                                <Globe size={13} className="text-muted-foreground shrink-0" />
                                <span className="font-mono text-sm text-foreground flex-1">{group.host}</span>
                                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 font-medium">
                                    {group.count} calls
                                </span>
                            </div>
                        ))}
                    </div>
                </SectionCard>
            )}

            {/* Warnings */}
            {analysis.warnings.length > 0 && (
                <SectionCard icon={<BarChart2 size={15} className="text-yellow-500" />} title="Parser Warnings & Caveats">
                    <div className="space-y-2">
                        {analysis.warnings.map((w, i) => (
                            <div key={i} className="flex items-start gap-3 text-sm border border-yellow-200 dark:border-yellow-900 rounded-lg px-3 py-2.5 bg-yellow-50/50 dark:bg-yellow-950/30">
                                <AlertTriangle size={14} className="text-yellow-500 mt-0.5 shrink-0" />
                                <div className="min-w-0">
                                    <div className="font-mono text-[10px] text-muted-foreground mb-0.5">{w.code}</div>
                                    <div className="text-foreground">{w.message}</div>
                                    {w.file && <div className="text-[11px] font-mono text-muted-foreground mt-0.5">{w.file}</div>}
                                </div>
                            </div>
                        ))}
                    </div>
                </SectionCard>
            )}
        </div>
    );
}

// ── Helpers ───────────────────────────────────────────────────────────────────

type Color = 'green' | 'amber' | 'red' | 'blue';
const COLOR_CLASSES: Record<Color, string> = {
    green: 'bg-green-500/10 text-green-600 dark:text-green-400',
    amber: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    red: 'bg-red-500/10 text-red-600 dark:text-red-400',
    blue: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
};

function StatPill({ label, value, color }: { label: string; value: string | number; color: Color }) {
    return (
        <div className={`rounded-xl p-3 text-center ${COLOR_CLASSES[color]}`}>
            <div className="text-2xl font-bold">{value}</div>
            <div className="text-xs mt-0.5 opacity-80">{label}</div>
        </div>
    );
}

function LegacySmell({ type, label, detail, onClick }: {
    type: string; label: string; detail: string; onClick?: () => void;
}) {
    const typeColor: Record<string, string> = {
        'Fat Controller': 'bg-orange-500/15 text-orange-600 dark:text-orange-400',
        'God Service': 'bg-red-500/15 text-red-600 dark:text-red-400',
        'Raw SQL Heavy': 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
    };
    return (
        <button
            onClick={onClick}
            disabled={!onClick}
            className="flex items-start gap-2.5 text-xs w-full text-left hover:bg-muted/40 rounded-lg p-2 transition-colors disabled:cursor-default"
        >
            <span className={`shrink-0 text-[9px] font-bold px-1.5 py-0.5 rounded mt-0.5 ${typeColor[type] ?? 'bg-muted text-muted-foreground'}`}>
                {type}
            </span>
            <div className="min-w-0">
                <div className="font-medium text-foreground truncate">{label}</div>
                <div className="text-muted-foreground">{detail} — consider refactoring</div>
            </div>
        </button>
    );
}
