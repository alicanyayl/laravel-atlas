import { useState, useRef, useEffect } from 'react';
import {
    Network, Table2, Globe, Lightbulb, HeartPulse,
    ChevronRight, Plus, MoreVertical,
    Pencil, Trash2, FolderOpen, DatabaseIcon,
} from 'lucide-react';
import type { AppView } from '../../store/useAppStore';
import type { AnalysisResult } from '../../core/types';
import type { ProjectSummary } from '../../core/persistence/projectRepository';

interface SidebarProps {
    view: AppView;
    onViewChange: (v: AppView) => void;
    analysis: AnalysisResult | null;
    projects: ProjectSummary[];
    currentProjectId: string | null;
    onOpenProject: (summary: ProjectSummary) => void;
    onDeleteProject: (id: string) => void;
    onRenameProject: (id: string, newName: string) => void;
    onNewScan: () => void;
}

const NAV_ITEMS: { id: AppView; label: string; icon: React.ReactNode; requiresAnalysis: boolean }[] = [
    { id: 'graph', label: 'Graph', icon: <Network size={16} />, requiresAnalysis: true },
    { id: 'tables', label: 'Tables', icon: <Table2 size={16} />, requiresAnalysis: true },
    { id: 'requests', label: 'Requests', icon: <Globe size={16} />, requiresAnalysis: true },
    { id: 'insights', label: 'Insights', icon: <Lightbulb size={16} />, requiresAnalysis: true },
    { id: 'health', label: 'Health', icon: <HeartPulse size={16} />, requiresAnalysis: true },
];

function relativeTime(iso: string): string {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
}

interface ProjectMenuProps {
    summary: ProjectSummary;
    isActive: boolean;
    onOpen: () => void;
    onRename: () => void;
    onDelete: () => void;
}

function ProjectItem({ summary, isActive, onOpen, onRename, onDelete }: ProjectMenuProps) {
    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!menuOpen) return;
        const handle = (e: MouseEvent) => {
            if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
        };
        document.addEventListener('mousedown', handle);
        return () => document.removeEventListener('mousedown', handle);
    }, [menuOpen]);

    return (
        <div
            className={`group relative flex items-center gap-2 px-2 py-2 rounded-lg cursor-pointer transition-colors text-sm
        ${isActive
                    ? 'bg-primary/15 text-primary font-medium'
                    : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'}`}
            onClick={onOpen}
        >
            <FolderOpen size={13} className={isActive ? 'text-primary' : 'text-muted-foreground'} />
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                    <span className="truncate text-[13px] leading-tight">{summary.name}</span>
                    {summary.healthScore != null && (
                        <span className={`shrink-0 text-[9px] font-bold px-1.5 py-0.5 rounded-full ${summary.healthScore >= 70
                            ? 'bg-green-500/15 text-green-600 dark:text-green-400'
                            : summary.healthScore >= 40
                                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                : 'bg-red-500/15 text-red-600 dark:text-red-400'
                            }`}>
                            {summary.healthScore}
                        </span>
                    )}
                </div>
                <div className="text-[10px] text-muted-foreground leading-tight">
                    {summary.stats.routes}R · {summary.stats.models}M · {summary.stats.tables}T · {relativeTime(summary.updatedAt)}
                </div>
            </div>

            {/* 3-dot menu */}
            <div ref={menuRef} className="relative">
                <button
                    onClick={e => { e.stopPropagation(); setMenuOpen(o => !o); }}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-muted transition-opacity"
                >
                    <MoreVertical size={13} />
                </button>

                {menuOpen && (
                    <div className="absolute right-0 top-6 z-50 bg-popover border border-border rounded-lg shadow-lg py-1 w-36 text-xs">
                        <button
                            className="flex items-center gap-2 w-full px-3 py-1.5 hover:bg-muted transition-colors"
                            onClick={e => { e.stopPropagation(); setMenuOpen(false); onRename(); }}
                        >
                            <Pencil size={12} /> Rename
                        </button>
                        <button
                            className="flex items-center gap-2 w-full px-3 py-1.5 hover:bg-muted transition-colors"
                            onClick={e => { e.stopPropagation(); setMenuOpen(false); onOpen(); }}
                        >
                            <FolderOpen size={12} /> Open
                        </button>
                        <div className="my-1 border-t border-border" />
                        <button
                            className="flex items-center gap-2 w-full px-3 py-1.5 hover:bg-destructive/10 text-destructive transition-colors"
                            onClick={e => { e.stopPropagation(); setMenuOpen(false); onDelete(); }}
                        >
                            <Trash2 size={12} /> Delete
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

export function Sidebar({
    view, onViewChange, analysis, projects, currentProjectId,
    onOpenProject, onDeleteProject, onRenameProject, onNewScan,
}: SidebarProps) {
    const [deleteTarget, setDeleteTarget] = useState<ProjectSummary | null>(null);
    const [renameTarget, setRenameTarget] = useState<ProjectSummary | null>(null);
    const [renamingName, setRenamingName] = useState('');

    const handleRename = (summary: ProjectSummary) => {
        setRenameTarget(summary);
        setRenamingName(summary.name);
    };

    const submitRename = () => {
        if (renameTarget && renamingName.trim()) {
            onRenameProject(renameTarget.id, renamingName.trim());
        }
        setRenameTarget(null);
    };

    return (
        <>
            <aside className="flex flex-col w-56 min-h-screen border-r border-border bg-sidebar shrink-0 overflow-hidden">
                {/* Logo */}
                <div className="flex items-center gap-2 px-4 py-4 border-b border-border shrink-0">
                    <img src="/src/assets/php-atlas.png" className="w-10 h-10" alt="asd" />
                    <div className="min-w-0">
                        <div className="text-sm font-semibold text-foreground leading-tight">Laravel Atlas</div>
                    </div>
                </div>

                {/* New Scan button */}
                <div className="px-2 pt-3 pb-1 shrink-0">
                    <button
                        onClick={onNewScan}
                        className="flex items-center gap-2 w-full px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
                    >
                        <Plus size={14} />
                        New Scan
                    </button>
                </div>

                {/* Current project views */}
                {analysis && (
                    <div className="px-2 py-2 shrink-0">
                        <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider px-1 mb-1">Views</div>
                        {NAV_ITEMS.map(item => {
                            const active = view === item.id;
                            return (
                                <button
                                    key={item.id}
                                    onClick={() => onViewChange(item.id)}
                                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors w-full text-left mb-0.5
                    ${active
                                            ? 'bg-primary text-primary-foreground'
                                            : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'}`}
                                >
                                    {item.icon}
                                    <span className="flex-1">{item.label}</span>
                                    {active && <ChevronRight size={12} />}
                                </button>
                            );
                        })}
                    </div>
                )}

                {/* Projects list */}
                <div className="flex-1 overflow-y-auto px-2 py-1">
                    <div className="flex items-center justify-between px-1 mb-1.5">
                        <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Projects</div>
                        <DatabaseIcon size={10} className="text-muted-foreground" />
                    </div>

                    {projects.length === 0 ? (
                        <div className="text-[11px] text-muted-foreground text-center py-6 px-2 leading-snug">
                            No projects yet.<br />Scan a Laravel project to begin.
                        </div>
                    ) : (
                        <div className="space-y-0.5">
                            {projects.map(summary => (
                                <ProjectItem
                                    key={summary.id}
                                    summary={summary}
                                    isActive={summary.id === currentProjectId}
                                    onOpen={() => onOpenProject(summary)}
                                    onRename={() => handleRename(summary)}
                                    onDelete={() => setDeleteTarget(summary)}
                                />
                            ))}
                        </div>
                    )}
                </div>

                {/* Privacy notice */}
                <div className="px-2 pb-2 pt-1 shrink-0 border-t border-border mt-auto">
                    <div className="rounded-md bg-muted/60 px-2 py-1.5 text-[10px] text-muted-foreground leading-snug">
                        🔒 All data stored locally in your browser.
                    </div>
                </div>
            </aside>

            {/* Delete confirmation modal */}
            {deleteTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
                    <div className="bg-card border border-border rounded-2xl p-6 shadow-xl max-w-sm w-full mx-4">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center">
                                <Trash2 size={18} className="text-destructive" />
                            </div>
                            <div>
                                <h3 className="font-semibold text-foreground">Delete Project</h3>
                                <p className="text-xs text-muted-foreground">This cannot be undone</p>
                            </div>
                        </div>
                        <p className="text-sm text-foreground mb-5">
                            Delete <span className="font-semibold">"{deleteTarget.name}"</span>? All analysis data will be permanently removed.
                        </p>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setDeleteTarget(null)}
                                className="flex-1 px-4 py-2 rounded-lg border border-border text-sm hover:bg-muted transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => { onDeleteProject(deleteTarget.id); setDeleteTarget(null); }}
                                className="flex-1 px-4 py-2 rounded-lg bg-destructive text-white text-sm hover:bg-destructive/80 transition-colors"
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Rename modal */}
            {renameTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
                    <div className="bg-card border border-border rounded-2xl p-6 shadow-xl max-w-sm w-full mx-4">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                                <Pencil size={18} className="text-primary" />
                            </div>
                            <h3 className="font-semibold text-foreground">Rename Project</h3>
                        </div>
                        <input
                            autoFocus
                            type="text"
                            value={renamingName}
                            onChange={e => setRenamingName(e.target.value)}
                            onKeyDown={e => { if (e.key === 'Enter') submitRename(); if (e.key === 'Escape') setRenameTarget(null); }}
                            className="w-full px-3 py-2 rounded-lg border border-border text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring mb-4"
                        />
                        <div className="flex gap-2">
                            <button onClick={() => setRenameTarget(null)} className="flex-1 px-4 py-2 rounded-lg border border-border text-sm hover:bg-muted transition-colors">Cancel</button>
                            <button onClick={submitRename} className="flex-1 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm hover:bg-primary/90 transition-colors">Rename</button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
