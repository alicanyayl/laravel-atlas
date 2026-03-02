import type { AnalysisResult } from '../types';

/** Trigger a browser download of the analysis as JSON */
export function exportAnalysis(result: AnalysisResult, filename = 'analysis.json'): void {
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}

/** Parse an imported JSON File into an AnalysisResult */
export function importAnalysis(file: File): Promise<AnalysisResult> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target!.result as string) as AnalysisResult;
                if (data.version !== '1.0.0' || !data.nodes) {
                    reject(new Error('Invalid analysis.json format'));
                } else {
                    resolve(data);
                }
            } catch (err) {
                reject(err);
            }
        };
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsText(file);
    });
}
