import { Search, Moon, Sun, Download, Upload, Clock } from 'lucide-react';
import type { AnalysisResult } from '../../core/types';
import { exportAnalysis } from '../../core/persistence/jsonStore';

interface TopbarProps {
    searchQuery: string;
    onSearch: (q: string) => void;
    analysis: AnalysisResult | null;
    currentProjectName: string | null;
    onImportJSON: () => void;
    dark: boolean;
    onToggleDark: () => void;
}

function relativeTime(iso: string): string {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
}

export function Topbar({ searchQuery, onSearch, analysis, currentProjectName, onImportJSON, dark, onToggleDark }: TopbarProps) {
    return (
        <header className="flex items-center gap-3 px-4 py-2.5 border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-30 shrink-0">
            {/* Search */}
            <div className="relative max-w-xs w-full">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                    type="text"
                    placeholder="Search nodes…"
                    value={searchQuery}
                    onChange={e => onSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 text-sm bg-muted/50 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-ring focus:bg-background transition-colors"
                />
            </div>

            <div className="flex-1" />

            {/* Project info */}
            {analysis && (
                <div className="hidden sm:flex items-center gap-3 text-xs text-muted-foreground">
                    {currentProjectName && (
                        <span className="font-semibold text-foreground">{currentProjectName}</span>
                    )}
                    <span className="text-border">|</span>
                    <span>{analysis.stats.filesScanned} files</span>
                    <span>·</span>
                    <span className="font-medium text-foreground">{analysis.stats.nodes ?? analysis.nodes.length} nodes</span>
                    <span>·</span>
                    <span>{analysis.stats.edges} edges</span>
                    {analysis.generatedAt && (
                        <>
                            <span>·</span>
                            <span className="flex items-center gap-1">
                                <Clock size={11} />
                                {relativeTime(analysis.generatedAt)}
                            </span>
                        </>
                    )}
                </div>
            )}

            <div className="flex items-center gap-1.5">
                {/* Export JSON */}
                {analysis && (
                    <button
                        onClick={() => exportAnalysis(analysis)}
                        className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg border border-border hover:bg-muted transition-colors"
                    >
                        <Download size={13} />
                        Export
                    </button>
                )}

                {/* Import JSON */}
                <button
                    onClick={onImportJSON}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg bg-primary/10 text-primary border border-primary/20 hover:bg-primary/15 transition-colors"
                >
                    <Upload size={13} />
                    Import JSON
                </button>

                {/* Dark mode toggle */}
                <button
                    onClick={onToggleDark}
                    className="p-1.5 rounded-lg border border-border hover:bg-muted transition-colors"
                    title="Toggle dark mode"
                >
                    {dark ? <Sun size={15} /> : <Moon size={15} />}
                </button>
            </div>
        </header>
    );
}
