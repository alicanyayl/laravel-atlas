import { Handle, Position, type NodeProps } from '@xyflow/react';
import type { AnalysisNode, NodeType } from '../../core/types';

// Color scheme per node type
export const NODE_COLORS: Record<NodeType, { bg: string; border: string; text: string; badge: string }> = {
    route: { bg: 'bg-blue-50 dark:bg-blue-950', border: 'border-blue-300 dark:border-blue-700', text: 'text-blue-900 dark:text-blue-100', badge: 'bg-blue-500' },
    controller: { bg: 'bg-violet-50 dark:bg-violet-950', border: 'border-violet-300 dark:border-violet-700', text: 'text-violet-900 dark:text-violet-100', badge: 'bg-violet-500' },
    method: { bg: 'bg-purple-50 dark:bg-purple-950', border: 'border-purple-300 dark:border-purple-700', text: 'text-purple-900 dark:text-purple-100', badge: 'bg-purple-500' },
    model: { bg: 'bg-emerald-50 dark:bg-emerald-950', border: 'border-emerald-300 dark:border-emerald-700', text: 'text-emerald-900 dark:text-emerald-100', badge: 'bg-emerald-500' },
    table: { bg: 'bg-amber-50 dark:bg-amber-950', border: 'border-amber-300 dark:border-amber-700', text: 'text-amber-900 dark:text-amber-100', badge: 'bg-amber-500' },
    query: { bg: 'bg-orange-50 dark:bg-orange-950', border: 'border-orange-300 dark:border-orange-700', text: 'text-orange-900 dark:text-orange-100', badge: 'bg-orange-500' },
    request: { bg: 'bg-red-50 dark:bg-red-950', border: 'border-red-300 dark:border-red-700', text: 'text-red-900 dark:text-red-100', badge: 'bg-red-500' },
    'request-dynamic': { bg: 'bg-rose-50 dark:bg-rose-950', border: 'border-rose-300 dark:border-rose-700 border-dashed', text: 'text-rose-900 dark:text-rose-100', badge: 'bg-rose-400' },
    service: { bg: 'bg-cyan-50 dark:bg-cyan-950', border: 'border-cyan-300 dark:border-cyan-700', text: 'text-cyan-900 dark:text-cyan-100', badge: 'bg-cyan-500' },
    event: { bg: 'bg-pink-50 dark:bg-pink-950', border: 'border-pink-300 dark:border-pink-700', text: 'text-pink-900 dark:text-pink-100', badge: 'bg-pink-500' },
    middleware: { bg: 'bg-teal-50 dark:bg-teal-950', border: 'border-teal-300 dark:border-teal-700', text: 'text-teal-900 dark:text-teal-100', badge: 'bg-teal-500' },
    file: { bg: 'bg-gray-50 dark:bg-gray-900', border: 'border-gray-300 dark:border-gray-700', text: 'text-gray-900 dark:text-gray-100', badge: 'bg-gray-400' },
};

const TYPE_LABELS: Record<NodeType, string> = {
    route: 'ROUTE', controller: 'CTRL', method: 'METHOD', model: 'MODEL',
    table: 'TABLE', query: 'QUERY', request: 'HTTP', 'request-dynamic': 'HTTP?',
    service: 'SVC', event: 'EVENT', middleware: 'MW', file: 'FILE',
};

const CONFIDENCE_DOT: Record<string, string> = {
    high: 'bg-green-500',
    medium: 'bg-yellow-400',
    low: 'bg-red-400',
};

interface NodeData extends AnalysisNode {
    selected?: boolean;
    heatIntensity?: number;
    heatCount?: number;
}

export function AnalysisNodeRenderer({ data: rawData, selected }: NodeProps) {
    const data = rawData as unknown as NodeData;
    const colors = NODE_COLORS[data.type] ?? NODE_COLORS.file;
    const label = String(data.label ?? '');
    const shortLabel = label.length > 36 ? label.slice(0, 34) + '…' : label;

    const heatIntensity = data.heatIntensity as number | undefined;
    const isHeatmapActive = heatIntensity !== undefined;

    // When heatmap is active, apply red gradients. If 0 heat, make it faded.
    const heatStyle = isHeatmapActive ? {
        backgroundColor: `rgba(239, 68, 68, ${Math.max(0.05, heatIntensity * 0.95)})`,
        borderColor: `rgba(220, 38, 38, ${Math.max(0.2, heatIntensity * 0.8)})`,
        color: heatIntensity > 0.4 ? '#fff' : (document.documentElement.classList.contains('dark') ? '#f87171' : '#7f1d1d'),
    } : undefined;

    return (
        <div
            style={heatStyle}
            className={`
        min-w-[140px] max-w-[220px] rounded-xl border-2 shadow-sm text-left transition-all duration-150
        ${isHeatmapActive ? '' : `${colors.bg} ${colors.border} ${colors.text}`}
        ${selected ? 'ring-2 ring-primary ring-offset-1 shadow-md scale-105' : 'hover:shadow-md hover:scale-[1.02]'}
        ${isHeatmapActive && heatIntensity === 0 ? 'opacity-40 saturate-0' : ''}
      `}
        >
            <Handle type="target" position={Position.Left} className="!bg-border !w-2.5 !h-2.5 !border-2 !border-background" />

            <div className="px-3 py-2.5 space-y-1">
                <div className="flex items-center gap-1.5">
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded text-white ${colors.badge} tracking-wide`}>
                        {TYPE_LABELS[data.type]}
                    </span>
                    {isHeatmapActive && (data.heatCount ?? 0) > 0 && (
                        <span className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-white/20 text-white backdrop-blur-sm border border-white/20 ml-1">
                            🔥 {data.heatCount}
                        </span>
                    )}
                    <span
                        title={`Confidence: ${data.confidence}`}
                        className={`ml-auto w-1.5 h-1.5 rounded-full ${CONFIDENCE_DOT[data.confidence] ?? 'bg-gray-400'}`}
                    />
                </div>
                <div className="text-[12px] font-semibold leading-snug break-words">
                    {shortLabel}
                </div>
            </div>

            <Handle type="source" position={Position.Right} className="!bg-border !w-2.5 !h-2.5 !border-2 !border-background" />
        </div>
    );
}
