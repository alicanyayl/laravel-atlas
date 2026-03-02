import type { AnalysisResult } from '../types';

type FileSystemFileHandle = {
    createWritable(): Promise<{
        write(data: string): Promise<void>;
        close(): Promise<void>;
    }>;
};

const isSupported = (): boolean =>
    typeof window !== 'undefined' && 'showSaveFilePicker' in window;

/** Request a file handle from the File System Access API. Returns null if unsupported. */
export async function requestFileHandle(): Promise<FileSystemFileHandle | null> {
    if (!isSupported()) return null;
    try {
        const handle = await (window as unknown as {
            showSaveFilePicker(options: unknown): Promise<FileSystemFileHandle>
        }).showSaveFilePicker({
            suggestedName: 'analysis.json',
            types: [{ description: 'JSON file', accept: { 'application/json': ['.json'] } }],
        });
        return handle;
    } catch {
        return null; // User cancelled
    }
}

/** Save analysis to an existing file handle (auto-save mode) */
export async function saveWithFileHandle(
    result: AnalysisResult,
    handle: FileSystemFileHandle
): Promise<void> {
    const writable = await handle.createWritable();
    await writable.write(JSON.stringify(result, null, 2));
    await writable.close();
}

export const fileSystemAccessSupported = isSupported;
