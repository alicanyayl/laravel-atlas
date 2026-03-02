import { useState } from 'react';
import { Save, RefreshCw, X, CheckCircle2 } from 'lucide-react';
import type { AnalysisResult } from '../../core/types';

interface SaveProjectModalProps {
    analysis: AnalysisResult;
    currentProjectName: string | null;
    onSaveNew: (name: string) => void;
    onUpdate: () => void;
    onDismiss: () => void;
}

export function SaveProjectModal({ analysis, currentProjectName, onSaveNew, onUpdate, onDismiss }: SaveProjectModalProps) {
    const [name, setName] = useState(analysis.project.name || 'My Laravel Project');
    const [mode, setMode] = useState<'new' | 'update'>(currentProjectName ? 'update' : 'new');

    const handleSave = () => {
        if (mode === 'new') {
            if (name.trim()) onSaveNew(name.trim());
        } else {
            onUpdate();
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="bg-card border border-border rounded-2xl p-6 shadow-xl max-w-md w-full mx-4">
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                            <Save size={18} className="text-primary" />
                        </div>
                        <div>
                            <h3 className="font-semibold text-foreground">Save Project</h3>
                            <p className="text-xs text-muted-foreground">Scan complete — persist to local storage?</p>
                        </div>
                    </div>
                    <button onClick={onDismiss} className="p-1.5 rounded-lg hover:bg-muted transition-colors">
                        <X size={16} className="text-muted-foreground" />
                    </button>
                </div>

                {/* Stats summary */}
                <div className="grid grid-cols-4 gap-2 mb-5 p-3 bg-muted/40 rounded-xl">
                    {[
                        ['Routes', analysis.stats.routes],
                        ['Models', analysis.stats.models],
                        ['Tables', analysis.stats.tables],
                        ['Edges', analysis.stats.edges],
                    ].map(([label, val]) => (
                        <div key={label as string} className="text-center">
                            <div className="text-lg font-bold text-foreground">{val}</div>
                            <div className="text-[10px] text-muted-foreground">{label}</div>
                        </div>
                    ))}
                </div>

                {/* Mode toggle (only if existing project open) */}
                {currentProjectName && (
                    <div className="flex rounded-lg border border-border overflow-hidden mb-4 text-sm">
                        <button
                            onClick={() => setMode('update')}
                            className={`flex-1 flex items-center justify-center gap-1.5 py-2 transition-colors ${mode === 'update' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
                        >
                            <RefreshCw size={13} />
                            Update "{currentProjectName}"
                        </button>
                        <button
                            onClick={() => setMode('new')}
                            className={`flex-1 flex items-center justify-center gap-1.5 py-2 transition-colors ${mode === 'new' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
                        >
                            <Save size={13} />
                            Save as New
                        </button>
                    </div>
                )}

                {/* Name input (only for new) */}
                {mode === 'new' && (
                    <div className="mb-4">
                        <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Project Name</label>
                        <input
                            autoFocus
                            type="text"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && handleSave()}
                            className="w-full px-3 py-2 rounded-lg border border-border text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
                            placeholder="My Laravel Project"
                        />
                    </div>
                )}

                {/* Actions */}
                <div className="flex gap-2">
                    <button
                        onClick={onDismiss}
                        className="flex-1 px-4 py-2 rounded-lg border border-border text-sm hover:bg-muted transition-colors"
                    >
                        Skip for Now
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={mode === 'new' && !name.trim()}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm hover:bg-primary/90 transition-colors disabled:opacity-50"
                    >
                        <CheckCircle2 size={14} />
                        Save Project
                    </button>
                </div>
            </div>
        </div>
    );
}
