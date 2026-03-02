import { useState, useEffect } from 'react';
import { HeartPulse, Shield, Code2, Boxes, Zap, AlertTriangle, CheckCircle, XCircle, Info } from 'lucide-react';
import type { AnalysisResult, ProjectHealth } from '../../core/types';
import { computeHealth } from '../../core/graph/healthEngine';

interface HealthViewProps {
    analysis: AnalysisResult;
}

function ScoreGauge({ score }: { score: number }) {
    const color = score >= 70 ? '#22c55e' : score >= 40 ? '#f59e0b' : '#ef4444';
    const label = score >= 70 ? 'Healthy' : score >= 40 ? 'Needs Attention' : 'Critical';
    const circumference = 2 * Math.PI * 52;
    const offset = circumference - (score / 100) * circumference;

    return (
        <div className="flex flex-col items-center gap-3">
            <div className="relative w-40 h-40">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                    <circle cx="60" cy="60" r="52" fill="none" stroke="currentColor" strokeWidth="10" className="text-muted/30" />
                    <circle
                        cx="60" cy="60" r="52" fill="none"
                        stroke={color} strokeWidth="10"
                        strokeDasharray={circumference}
                        strokeDashoffset={offset}
                        strokeLinecap="round"
                        style={{ transition: 'stroke-dashoffset 1s ease' }}
                    />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-4xl font-bold text-foreground">{score}</span>
                    <span className="text-xs text-muted-foreground">/100</span>
                </div>
            </div>
            <span className="text-sm font-semibold px-3 py-1 rounded-full text-white" style={{ background: color }}>
                {label}
            </span>
        </div>
    );
}

function ScoreBar({ label, score, detail, icon }: { label: string; score: number; detail: string; icon: React.ReactNode }) {
    const color = score >= 70 ? 'bg-green-500' : score >= 40 ? 'bg-amber-500' : 'bg-red-500';
    return (
        <div className="flex items-start gap-3 p-3 rounded-xl bg-muted/30 border border-border">
            <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center shrink-0 mt-0.5">
                {icon}
            </div>
            <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm font-medium text-foreground">{label}</span>
                    <span className="text-sm font-bold text-foreground">{score}</span>
                </div>
                <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden mb-1.5">
                    <div
                        className={`h-full rounded-full ${color} transition-all duration-700`}
                        style={{ width: `${score}%` }}
                    />
                </div>
                <p className="text-xs text-muted-foreground">{detail}</p>
            </div>
        </div>
    );
}

const ICONS = [
    <Code2 size={14} className="text-blue-500" />,
    <AlertTriangle size={14} className="text-amber-500" />,
    <Shield size={14} className="text-indigo-500" />,
    <Shield size={14} className="text-green-500" />,
    <Boxes size={14} className="text-purple-500" />,
    <Zap size={14} className="text-rose-500" />,
];

export function HealthView({ analysis }: HealthViewProps) {
    const [health, setHealth] = useState<ProjectHealth | null>(null);

    useEffect(() => {
        // Compute synchronously (fast enough for UI)
        const result = computeHealth(analysis);
        setHealth(result);
    }, [analysis]);

    if (!health) {
        return (
            <div className="flex items-center justify-center h-full text-muted-foreground text-sm gap-2">
                <HeartPulse size={16} className="animate-pulse" /> Computing health score...
            </div>
        );
    }

    const statCards = [
        {
            label: 'Routes Scanned',
            value: analysis.stats.routes,
            icon: <CheckCircle size={14} className="text-green-500" />,
        },
        {
            label: 'Tables Referenced',
            value: analysis.stats.tables,
            icon: <Info size={14} className="text-blue-500" />,
        },
        {
            label: 'Middleware Coverage',
            value: `${Math.round(health.middlewareCoverage * 100)}%`,
            icon: <Shield size={14} className="text-indigo-500" />,
        },
        {
            label: 'Dead Code Ratio',
            value: `${Math.round(health.deadCodeRatio * 100)}%`,
            icon: health.deadCodeRatio > 0.2
                ? <XCircle size={14} className="text-red-500" />
                : <CheckCircle size={14} className="text-green-500" />,
        },
    ];

    return (
        <div className="p-6 max-w-4xl mx-auto">
            <div className="flex items-center gap-3 mb-6">
                <HeartPulse size={22} className="text-primary" />
                <div>
                    <h2 className="text-xl font-bold text-foreground">Project Health</h2>
                    <p className="text-xs text-muted-foreground">{analysis.project.name}</p>
                </div>
            </div>

            {/* Main gauge + stat cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <div className="md:col-span-1 bg-card border border-border rounded-2xl p-6 flex items-center justify-center shadow-sm">
                    <ScoreGauge score={health.score} />
                </div>
                <div className="md:col-span-2 grid grid-cols-2 gap-3">
                    {statCards.map(c => (
                        <div key={c.label} className="bg-card border border-border rounded-2xl p-4 shadow-sm">
                            <div className="flex items-center gap-2 mb-2">
                                {c.icon}
                                <span className="text-xs text-muted-foreground">{c.label}</span>
                            </div>
                            <div className="text-2xl font-bold text-foreground">{c.value}</div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Breakdown */}
            <div className="bg-card border border-border rounded-2xl p-5 shadow-sm mb-6">
                <h3 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
                    <Zap size={14} className="text-primary" /> Dimension Breakdown
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {health.breakdown.map((b, i) => (
                        <ScoreBar key={b.label} label={b.label} score={b.score} detail={b.detail} icon={ICONS[i % ICONS.length]} />
                    ))}
                </div>
            </div>

            {/* Recommendations */}
            <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
                <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                    <AlertTriangle size={14} className="text-amber-500" /> Recommendations
                </h3>
                <div className="space-y-2 text-sm text-muted-foreground">
                    {health.rawSqlRatio > 0.2 && (
                        <div className="flex items-start gap-2">
                            <XCircle size={14} className="text-red-500 mt-0.5 shrink-0" />
                            <span>Replace DB::table() calls with Eloquent models to reduce raw SQL risk.</span>
                        </div>
                    )}
                    {health.deadCodeRatio > 0.15 && (
                        <div className="flex items-start gap-2">
                            <XCircle size={14} className="text-amber-500 mt-0.5 shrink-0" />
                            <span>Remove or route orphan controllers — they represent unreachable entry points.</span>
                        </div>
                    )}
                    {health.middlewareCoverage < 0.6 && (
                        <div className="flex items-start gap-2">
                            <XCircle size={14} className="text-amber-500 mt-0.5 shrink-0" />
                            <span>Low middleware coverage — consider adding auth middleware to unprotected routes.</span>
                        </div>
                    )}
                    {health.relationCompleteness < 0.4 && (
                        <div className="flex items-start gap-2">
                            <XCircle size={14} className="text-amber-500 mt-0.5 shrink-0" />
                            <span>Many models lack declared Eloquent relationships — add them for full schema visibility.</span>
                        </div>
                    )}
                    {health.dynamicRequestRatio > 0.3 && (
                        <div className="flex items-start gap-2">
                            <XCircle size={14} className="text-red-500 mt-0.5 shrink-0" />
                            <span>High number of dynamic HTTP targets — replace variable URLs with constants where possible.</span>
                        </div>
                    )}
                    {health.score >= 70 && (
                        <div className="flex items-start gap-2">
                            <CheckCircle size={14} className="text-green-500 mt-0.5 shrink-0" />
                            <span>Great project health! Keep enforcing middleware coverage and Eloquent best practices.</span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
