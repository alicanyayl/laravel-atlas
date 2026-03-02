import {
    getAllSummaries, putSummary, deleteSummary,
    getAnalysis, putAnalysis, deleteAnalysis,
    type ProjectSummary,
} from './indexedDb';
import type { AnalysisResult } from '../types';
import { computeHealth } from '../graph/healthEngine';

export type { ProjectSummary };

/** Generate a deterministic-ish project ID */
function generateId(name: string): string {
    const ts = Date.now().toString(36);
    const hash = Array.from(name).reduce((h, c) => ((h << 5) - h + c.charCodeAt(0)) | 0, 0);
    return `proj_${Math.abs(hash).toString(36)}_${ts}`;
}

function summaryFromAnalysis(id: string, name: string, analysis: AnalysisResult, prevCreatedAt?: string): ProjectSummary {
    const now = new Date().toISOString();
    const health = computeHealth(analysis);
    return {
        id,
        name,
        createdAt: prevCreatedAt ?? now,
        updatedAt: now,
        schemaVersion: 1,
        stats: {
            routes: analysis.stats.routes,
            controllers: analysis.stats.controllers,
            models: analysis.stats.models,
            tables: analysis.stats.tables,
            requests: analysis.stats.requests,
            edges: analysis.stats.edges,
            filesScanned: analysis.stats.filesScanned,
        },
        healthScore: health.score,
        securityScore: health.securityScore,
        deadCodeRatio: health.deadCodeRatio,
    };
}

// ── Public API ────────────────────────────────────────────────────────────────

export async function listProjects(): Promise<ProjectSummary[]> {
    return getAllSummaries();
}

export async function saveNewProject(name: string, analysis: AnalysisResult): Promise<ProjectSummary> {
    const id = generateId(name + analysis.generatedAt);
    const summary = summaryFromAnalysis(id, name, analysis);
    await putSummary(summary);
    await putAnalysis(id, analysis);
    return summary;
}

export async function updateProject(id: string, analysis: AnalysisResult, existingSummary: ProjectSummary): Promise<ProjectSummary> {
    const summary = summaryFromAnalysis(id, existingSummary.name, analysis, existingSummary.createdAt);
    await putSummary(summary);
    await putAnalysis(id, analysis);
    return summary;
}

export async function loadProject(id: string): Promise<AnalysisResult | null> {
    return getAnalysis(id);
}

export async function renameProject(_id: string, newName: string, existing: ProjectSummary): Promise<ProjectSummary> {
    const updated: ProjectSummary = { ...existing, name: newName, updatedAt: new Date().toISOString() };
    await putSummary(updated);
    return updated;
}

export async function deleteProject(id: string): Promise<void> {
    await Promise.all([deleteSummary(id), deleteAnalysis(id)]);
}

export async function importProject(raw: string): Promise<ProjectSummary> {
    const data = JSON.parse(raw) as { analysis: AnalysisResult; name?: string };
    const name = data.name ?? data.analysis?.project?.name ?? 'Imported Project';
    return saveNewProject(name, data.analysis ?? (data as unknown as AnalysisResult));
}

export async function exportProject(id: string, summary: ProjectSummary): Promise<void> {
    const analysis = await loadProject(id);
    if (!analysis) throw new Error('Project not found');
    const payload = { name: summary.name, exportedAt: new Date().toISOString(), analysis };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${summary.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_analysis.json`;
    a.click();
    URL.revokeObjectURL(url);
}
