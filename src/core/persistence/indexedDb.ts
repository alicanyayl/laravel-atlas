import { openDB, type IDBPDatabase } from 'idb';
import type { AnalysisResult } from '../types';

export const DB_NAME = 'laravel-usage-mapper';
export const DB_VERSION = 1;
export const STORE_SUMMARIES = 'project-summaries';
export const STORE_ANALYSES = 'project-analyses';

export interface ProjectSummary {
    id: string;
    name: string;
    createdAt: string;
    updatedAt: string;
    schemaVersion: 1;
    stats: {
        routes: number;
        controllers: number;
        models: number;
        tables: number;
        requests: number;
        edges: number;
        filesScanned: number;
    };
    // Optional health snapshot (computed on save)
    healthScore?: number;         // 0–100
    securityScore?: number;       // 0–100
    deadCodeRatio?: number;       // 0–1
}

export interface StoredProject {
    id: string;
    analysis: AnalysisResult;
}

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
    if (!dbPromise) {
        dbPromise = openDB(DB_NAME, DB_VERSION, {
            upgrade(db) {
                if (!db.objectStoreNames.contains(STORE_SUMMARIES)) {
                    db.createObjectStore(STORE_SUMMARIES, { keyPath: 'id' });
                }
                if (!db.objectStoreNames.contains(STORE_ANALYSES)) {
                    db.createObjectStore(STORE_ANALYSES, { keyPath: 'id' });
                }
            },
        });
    }
    return dbPromise;
}

// ── Summaries (fast sidebar list) ─────────────────────────────────────────────

export async function getAllSummaries(): Promise<ProjectSummary[]> {
    try {
        const db = await getDb();
        const all = await db.getAll(STORE_SUMMARIES) as ProjectSummary[];
        return all.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    } catch {
        return loadSummariesFromLocalStorage();
    }
}

export async function putSummary(summary: ProjectSummary): Promise<void> {
    try {
        const db = await getDb();
        await db.put(STORE_SUMMARIES, summary);
    } catch {
        saveSummaryToLocalStorage(summary);
    }
}

export async function deleteSummary(id: string): Promise<void> {
    try {
        const db = await getDb();
        await db.delete(STORE_SUMMARIES, id);
    } catch {
        deleteSummaryFromLocalStorage(id);
    }
}

// ── Full Analysis (lazy-loaded) ───────────────────────────────────────────────

export async function getAnalysis(id: string): Promise<AnalysisResult | null> {
    try {
        const db = await getDb();
        const stored = await db.get(STORE_ANALYSES, id) as StoredProject | undefined;
        return stored?.analysis ?? null;
    } catch {
        return getAnalysisFromLocalStorage(id);
    }
}

export async function putAnalysis(id: string, analysis: AnalysisResult): Promise<void> {
    try {
        const db = await getDb();
        await db.put(STORE_ANALYSES, { id, analysis });
    } catch {
        saveAnalysisToLocalStorage(id, analysis);
    }
}

export async function deleteAnalysis(id: string): Promise<void> {
    try {
        const db = await getDb();
        await db.delete(STORE_ANALYSES, id);
    } catch {
        deleteAnalysisFromLocalStorage(id);
    }
}

// ── localStorage fallbacks ─────────────────────────────────────────────────────

const LS_SUMMARIES_KEY = 'lum_summaries';

function loadSummariesFromLocalStorage(): ProjectSummary[] {
    try {
        return JSON.parse(localStorage.getItem(LS_SUMMARIES_KEY) ?? '[]');
    } catch { return []; }
}

function saveSummaryToLocalStorage(summary: ProjectSummary): void {
    const all = loadSummariesFromLocalStorage();
    const idx = all.findIndex(s => s.id === summary.id);
    if (idx >= 0) all[idx] = summary; else all.unshift(summary);
    try { localStorage.setItem(LS_SUMMARIES_KEY, JSON.stringify(all)); } catch { /* storage full */ }
}

function deleteSummaryFromLocalStorage(id: string): void {
    const all = loadSummariesFromLocalStorage().filter(s => s.id !== id);
    try { localStorage.setItem(LS_SUMMARIES_KEY, JSON.stringify(all)); } catch { /* noop */ }
}

function getAnalysisFromLocalStorage(id: string): AnalysisResult | null {
    try {
        const raw = localStorage.getItem(`lum_analysis_${id}`);
        return raw ? JSON.parse(raw) : null;
    } catch { return null; }
}

function saveAnalysisToLocalStorage(id: string, analysis: AnalysisResult): void {
    try {
        localStorage.setItem(`lum_analysis_${id}`, JSON.stringify(analysis));
    } catch { /* storage full — silently skip */ }
}

function deleteAnalysisFromLocalStorage(id: string): void {
    try { localStorage.removeItem(`lum_analysis_${id}`); } catch { /* noop */ }
}
