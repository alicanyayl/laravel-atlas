import { useCallback, useState } from 'react';
import { Upload, FolderOpen, Play, AlertCircle, CheckCircle2 } from 'lucide-react';
import type { ScanOptions } from '../../core/types';
import { demoData } from '../../core/demoData';
import type { AnalysisResult } from '../../core/types';

interface ImportPanelProps {
    onScan: (files: { path: string; content: string }[]) => void;
    onLoadDemo: (data: AnalysisResult) => void;
    scanning: boolean;
    progress: { scanned: number; total: number; currentFile: string } | null;
    options: ScanOptions;
    onOptionsChange: (opts: Partial<ScanOptions>) => void;
    error: string | null;
}

const OPTION_LABELS: Array<{ key: keyof ScanOptions; label: string; desc: string }> = [
    { key: 'scanMigrations', label: 'Scan Migrations', desc: 'Extract table definitions from database/migrations' },
    { key: 'scanEloquent', label: 'Scan Eloquent', desc: 'Detect Eloquent model usage and relationships' },
    { key: 'scanQueryBuilder', label: 'Scan Query Builder', desc: 'Detect DB::table and builder calls' },
    { key: 'scanRawSQL', label: 'Scan Raw SQL', desc: 'Analyze raw SQL strings (medium confidence)' },
    { key: 'scanExternalRequests', label: 'Scan HTTP Requests', desc: 'Detect outbound Guzzle/Http/curl calls' },
    { key: 'includeViews', label: 'Include Views & JS', desc: 'Also scan resources/views and resources/js' },
];

export function ImportPanel({ onScan, onLoadDemo, scanning, progress, options, onOptionsChange, error }: ImportPanelProps) {
    const [dragging, setDragging] = useState(false);
    const [fileCount, setFileCount] = useState<number | null>(null);

    const readFiles = useCallback(async (fileList: FileList): Promise<{ path: string; content: string }[]> => {
        const result: { path: string; content: string }[] = [];
        const textDecoder = new TextDecoder('utf-8', { fatal: false });

        const promises = Array.from(fileList)
            .filter(f => f.name.endsWith('.php') || f.name.endsWith('.blade.php'))
            .map(async (file) => {
                try {
                    const buffer = await file.arrayBuffer();
                    const content = textDecoder.decode(buffer);
                    // Use webkitRelativePath for folder uploads
                    const path = (file as File & { webkitRelativePath: string }).webkitRelativePath || file.name;
                    return { path, content };
                } catch {
                    return null;
                }
            });

        const results = await Promise.all(promises);
        result.push(...results.filter(Boolean) as { path: string; content: string }[]);
        return result;
    }, []);

    const handleFiles = useCallback(async (fileList: FileList) => {
        const files = await readFiles(fileList);
        setFileCount(files.length);
        onScan(files);
    }, [readFiles, onScan]);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setDragging(false);
        if (e.dataTransfer.files.length > 0) {
            handleFiles(e.dataTransfer.files);
        }
    }, [handleFiles]);

    const handleFolderInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            handleFiles(e.target.files);
        }
    }, [handleFiles]);

    const progressPct = progress ? Math.round((progress.scanned / Math.max(progress.total, 1)) * 100) : 0;

    return (
        <div className="flex flex-col items-center justify-center min-h-full py-12 px-8 max-w-3xl mx-auto w-full gap-8">
            {/* Hero */}
            <div className="text-center space-y-2">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl ">
                    <img src="/src/assets/php-atlas.png" alt="asd" />
                </div>
                <h1 className="text-3xl font-bold text-foreground">Laravel Atlas</h1>
                <p className="text-muted-foreground max-w-md">
                    Drop a Laravel project folder to analyze routes, controllers, models, tables, and HTTP requests — entirely in your browser.
                </p>
            </div>

            {/* Drop zone */}
            <div
                onDragOver={e => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                className={`
          relative w-full rounded-2xl border-2 border-dashed transition-all duration-200 flex flex-col items-center justify-center py-14 px-8 gap-4 cursor-pointer group
          ${dragging ? 'border-primary bg-primary/5 scale-[1.01]' : 'border-border hover:border-primary/50 hover:bg-muted/30'}
        `}
            >
                <Upload size={40} className={`${dragging ? 'text-primary' : 'text-muted-foreground group-hover:text-primary'} transition-colors`} />
                <div className="text-center">
                    <p className="font-semibold text-foreground">Drag & drop your Laravel project</p>
                    <p className="text-sm text-muted-foreground">or click below to select a folder</p>
                </div>

                <label className="mt-2 cursor-pointer">
                    <input
                        type="file"
                        // @ts-expect-error - webkitdirectory is non-standard
                        webkitdirectory=""
                        multiple
                        className="sr-only"
                        onChange={handleFolderInput}
                    />
                    <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors">
                        <FolderOpen size={15} />
                        Select Folder
                    </span>
                </label>

                <p className="text-xs text-muted-foreground">
                    vendor/, node_modules/, storage/ are excluded automatically
                </p>
            </div>

            {/* Progress */}
            {scanning && progress && (
                <div className="w-full space-y-2">
                    <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Scanning {progress.scanned} / {progress.total} PHP files…</span>
                        <span>{progressPct}%</span>
                    </div>
                    <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                        <div
                            className="h-full bg-primary rounded-full transition-all duration-300"
                            style={{ width: `${progressPct}%` }}
                        />
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate">{progress.currentFile}</p>
                </div>
            )}

            {/* File count */}
            {fileCount !== null && !scanning && (
                <div className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400">
                    <CheckCircle2 size={16} />
                    Scanned {fileCount} PHP files
                </div>
            )}

            {/* Error */}
            {error && (
                <div className="flex items-center gap-2 text-sm text-destructive">
                    <AlertCircle size={16} />
                    {error}
                </div>
            )}

            {/* Options grid */}
            <div className="w-full bg-card border border-border rounded-xl p-5 space-y-3">
                <h3 className="text-sm font-semibold text-foreground">Scan Options</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {OPTION_LABELS.map(({ key, label, desc }) => (
                        <label key={key} className="flex items-start gap-3 cursor-pointer group">
                            <input
                                type="checkbox"
                                checked={options[key] as boolean}
                                onChange={e => onOptionsChange({ [key]: e.target.checked })}
                                className="mt-0.5 h-4 w-4 rounded border-border text-primary accent-primary cursor-pointer"
                            />
                            <div>
                                <div className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">{label}</div>
                                <div className="text-xs text-muted-foreground">{desc}</div>
                            </div>
                        </label>
                    ))}
                </div>
            </div>

            {/* Demo button */}
            <button
                onClick={() => onLoadDemo(demoData)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-border hover:bg-muted font-medium text-sm transition-colors"
            >
                <Play size={15} />
                Load Demo Dataset
            </button>
        </div>
    );
}
