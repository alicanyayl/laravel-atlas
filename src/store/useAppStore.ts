import { useState, useCallback, useRef, useEffect } from 'react';
import type { AnalysisResult, ScanOptions, WorkerOutput } from '../core/types';
import { defaultScanOptions } from '../core/types';
import { mergeAnalysis } from '../core/parser/builder/buildGraph';
import { fileIndex } from '../core/files/fileIndex';
import {
    listProjects, saveNewProject, updateProject, loadProject,
    deleteProject as dbDeleteProject, renameProject as dbRenameProject,
    type ProjectSummary,
} from '../core/persistence/projectRepository';

export type AppView = 'import' | 'graph' | 'tables' | 'requests' | 'insights' | 'health';

export interface AppState {
    view: AppView;
    analysis: AnalysisResult | null;
    currentProjectId: string | null;
    currentProjectName: string | null;
    projects: ProjectSummary[];
    scanOptions: ScanOptions;
    scanning: boolean;
    scanProgress: { scanned: number; total: number; currentFile: string } | null;
    selectedNodeId: string | null;
    searchQuery: string;
    nodeTypeFilter: Set<string>;
    error: string | null;
    // Post-scan save prompt
    pendingSaveAnalysis: AnalysisResult | null;
}

const INITIAL_STATE: AppState = {
    view: 'import',
    analysis: null,
    currentProjectId: null,
    currentProjectName: null,
    projects: [],
    scanOptions: defaultScanOptions,
    scanning: false,
    scanProgress: null,
    selectedNodeId: null,
    searchQuery: '',
    nodeTypeFilter: new Set(),
    error: null,
    pendingSaveAnalysis: null,
};

export function useAppStore() {
    const [state, setState] = useState<AppState>(INITIAL_STATE);
    const workerRef = useRef<Worker | null>(null);

    // Load project list from IndexedDB on mount
    useEffect(() => {
        listProjects().then(projects => {
            setState(s => ({ ...s, projects }));
        });
    }, []);

    const setView = useCallback((view: AppView) => setState(s => ({ ...s, view })), []);
    const setSelectedNode = useCallback((id: string | null) => setState(s => ({ ...s, selectedNodeId: id })), []);
    const setSearchQuery = useCallback((q: string) => setState(s => ({ ...s, searchQuery: q })), []);
    const setNodeTypeFilter = useCallback((types: Set<string>) => setState(s => ({ ...s, nodeTypeFilter: types })), []);
    const setScanOptions = useCallback((opts: Partial<ScanOptions>) => setState(s => ({ ...s, scanOptions: { ...s.scanOptions, ...opts } })), []);
    const setError = useCallback((error: string | null) => setState(s => ({ ...s, error })), []);

    const setAnalysis = useCallback((analysis: AnalysisResult | null) => {
        setState(s => ({ ...s, analysis, view: analysis ? 'graph' : 'import', pendingSaveAnalysis: null }));
    }, []);

    // ── Open saved project ──────────────────────────────────────────────────────
    const openProject = useCallback(async (summary: ProjectSummary) => {
        setState(s => ({ ...s, scanning: true, error: null }));
        try {
            const analysis = await loadProject(summary.id);
            if (!analysis) throw new Error('Project data not found');
            setState(s => ({
                ...s,
                analysis,
                currentProjectId: summary.id,
                currentProjectName: summary.name,
                view: 'graph',
                scanning: false,
                selectedNodeId: null,
            }));
        } catch (e) {
            setState(s => ({ ...s, scanning: false, error: String(e) }));
        }
    }, []);

    // ── Save as new project ─────────────────────────────────────────────────────
    const saveProject = useCallback(async (name: string, analysis: AnalysisResult) => {
        try {
            const summary = await saveNewProject(name, analysis);
            setState(s => ({
                ...s,
                projects: [summary, ...s.projects],
                currentProjectId: summary.id,
                currentProjectName: summary.name,
                analysis,
                pendingSaveAnalysis: null,
                view: 'graph',
            }));
        } catch (e) {
            setState(s => ({ ...s, error: String(e) }));
        }
    }, []);

    // ── Update existing project ─────────────────────────────────────────────────
    const updateCurrentProject = useCallback(async (analysis: AnalysisResult) => {
        const { currentProjectId, projects } = state;
        if (!currentProjectId) return;
        const existing = projects.find(p => p.id === currentProjectId);
        if (!existing) return;
        try {
            const updated = await updateProject(currentProjectId, analysis, existing);
            setState(s => ({
                ...s,
                projects: s.projects.map(p => p.id === currentProjectId ? updated : p),
                analysis,
                pendingSaveAnalysis: null,
            }));
        } catch (e) {
            setState(s => ({ ...s, error: String(e) }));
        }
    }, [state]);

    // ── Delete project ──────────────────────────────────────────────────────────
    const deleteProject = useCallback(async (id: string) => {
        try {
            await dbDeleteProject(id);
            setState(s => {
                const projects = s.projects.filter(p => p.id !== id);
                const isActive = s.currentProjectId === id;
                return {
                    ...s,
                    projects,
                    ...(isActive ? {
                        analysis: null,
                        currentProjectId: null,
                        currentProjectName: null,
                        view: 'import' as AppView,
                    } : {}),
                };
            });
        } catch (e) {
            setState(s => ({ ...s, error: String(e) }));
        }
    }, []);

    // ── Rename project ──────────────────────────────────────────────────────────
    const renameProject = useCallback(async (id: string, newName: string) => {
        const existing = state.projects.find(p => p.id === id);
        if (!existing) return;
        try {
            const updated = await dbRenameProject(id, newName, existing);
            setState(s => ({
                ...s,
                projects: s.projects.map(p => p.id === id ? updated : p),
                ...(s.currentProjectId === id ? { currentProjectName: newName } : {}),
            }));
        } catch (e) {
            setState(s => ({ ...s, error: String(e) }));
        }
    }, [state.projects]);

    // ── Dismiss pending save ────────────────────────────────────────────────────
    const dismissPendingSave = useCallback(() => {
        setState(s => ({ ...s, pendingSaveAnalysis: null }));
    }, []);

    // ── Scan files ──────────────────────────────────────────────────────────────
    const scanFiles = useCallback(
        (files: { path: string; content: string }[]) => {
            fileIndex.index(files);

            if (workerRef.current) workerRef.current.terminate();

            setState(s => ({ ...s, scanning: true, scanProgress: null, error: null, pendingSaveAnalysis: null }));

            const worker = new Worker(
                new URL('../core/parser/workers/scanner.worker.ts', import.meta.url),
                { type: 'module' }
            );
            workerRef.current = worker;

            const previousAnalysis = state.analysis ?? undefined;

            worker.onmessage = (e: MessageEvent<WorkerOutput>) => {
                const msg = e.data;
                if (msg.type === 'progress') {
                    setState(s => ({ ...s, scanProgress: { scanned: msg.scanned, total: msg.total, currentFile: msg.currentFile } }));
                } else if (msg.type === 'complete') {
                    const result = previousAnalysis ? mergeAnalysis(previousAnalysis, msg.result) : msg.result;
                    setState(s => ({
                        ...s,
                        analysis: result,
                        scanning: false,
                        scanProgress: null,
                        view: 'graph',
                        pendingSaveAnalysis: result, // prompt user to save
                    }));
                    worker.terminate();
                } else if (msg.type === 'error') {
                    setState(s => ({ ...s, error: msg.message, scanning: false }));
                    worker.terminate();
                }
            };

            worker.onerror = (err) => {
                setState(s => ({ ...s, error: err.message, scanning: false }));
                worker.terminate();
            };

            worker.postMessage({ files, options: state.scanOptions, previousAnalysis });
        },
        [state.analysis, state.scanOptions]
    );

    // ── Reset ───────────────────────────────────────────────────────────────────
    const reset = useCallback(() => {
        setState(s => ({
            ...s,
            analysis: null,
            currentProjectId: null,
            currentProjectName: null,
            view: 'import',
            selectedNodeId: null,
            pendingSaveAnalysis: null,
        }));
    }, []);

    return {
        state,
        actions: {
            setView, setAnalysis, setSelectedNode, setSearchQuery, setNodeTypeFilter,
            setScanOptions, scanFiles, setError, openProject, saveProject,
            updateCurrentProject, deleteProject, renameProject, dismissPendingSave, reset,
        },
    };
}

export type AppActions = ReturnType<typeof useAppStore>['actions'];
