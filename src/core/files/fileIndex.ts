/**
 * File Index — stores file contents and provides snippet extraction for the Details Drawer.
 */

export interface Snippet {
    snippet: string;
    startLine: number;
    highlightedLine: number;
    totalLines: number;
}

class FileIndex {
    private store = new Map<string, string>();

    /** Index a list of files */
    index(files: { path: string; content: string }[]): void {
        this.store.clear();
        for (const f of files) {
            this.store.set(f.path, f.content);
        }
    }

    /** Add or update a single file */
    set(path: string, content: string): void {
        this.store.set(path, content);
    }

    getFile(path: string): string | undefined {
        return this.store.get(path);
    }

    /** Find the 1-based line number for a given character index in the content */
    findLineNumber(content: string, charIndex: number): number {
        const slice = content.slice(0, charIndex);
        return slice.split('\n').length;
    }

    /** Extract a snippet around a specific character index (match start) */
    getSnippetByIndex(
        path: string,
        matchIndex: number,
        contextLines = 5
    ): Snippet | null {
        const content = this.store.get(path);
        if (!content) return null;
        const lines = content.split('\n');
        const highlightedLine = this.findLineNumber(content, matchIndex);
        const startLine = Math.max(1, highlightedLine - contextLines);
        const endLine = Math.min(lines.length, highlightedLine + contextLines);
        const snippet = lines.slice(startLine - 1, endLine).join('\n');
        return { snippet, startLine, highlightedLine, totalLines: lines.length };
    }

    /** Extract a snippet around a specific 1-based line number */
    getSnippetByLine(
        path: string,
        lineNumber: number,
        contextLines = 5
    ): Snippet | null {
        const content = this.store.get(path);
        if (!content) return null;
        const lines = content.split('\n');
        const startLine = Math.max(1, lineNumber - contextLines);
        const endLine = Math.min(lines.length, lineNumber + contextLines);
        const snippet = lines.slice(startLine - 1, endLine).join('\n');
        return {
            snippet,
            startLine,
            highlightedLine: lineNumber,
            totalLines: lines.length,
        };
    }

    /** Find all line numbers containing a substring */
    findLines(path: string, search: string): number[] {
        const content = this.store.get(path);
        if (!content) return [];
        const lines = content.split('\n');
        const results: number[] = [];
        lines.forEach((line, i) => {
            if (line.includes(search)) results.push(i + 1);
        });
        return results;
    }

    get size(): number {
        return this.store.size;
    }

    clear(): void {
        this.store.clear();
    }
}

export const fileIndex = new FileIndex();
