import type { ExternalRequest } from '../../types';

// SHA-1 substitute: simple deterministic hash for deterministic IDs
export function simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const ch = str.charCodeAt(i);
        hash = (hash << 5) - hash + ch;
        hash |= 0;
    }
    return Math.abs(hash).toString(16).padStart(8, '0');
}

function extractHost(url: string): string | null {
    try {
        const u = new URL(url);
        return u.host;
    } catch {
        return null;
    }
}

function getLine(content: string, index: number): number {
    return content.slice(0, index).split('\n').length;
}

const PATTERNS: Array<{ regex: RegExp; method: string }> = [
    // Laravel Http facade
    { regex: /Http\s*::\s*(?:get|post|put|patch|delete|head|options)\s*\(\s*['"]([^'"]+)['"]/g, method: 'Http::' },
    { regex: /Http\s*::\s*(?:withHeaders|withToken|withBasicAuth|acceptJson)\s*\(.*?\)\s*->\s*(?:get|post|put|patch|delete)\s*\(\s*['"]([^'"]+)['"]/g, method: 'Http::' },
    // Guzzle
    { regex: /(?:new\s+Client\s*\(.*?\)|(?:\$\w+))\s*->\s*request\s*\(\s*['"][^'"]+['"]\s*,\s*['"]([^'"]+)['"]/g, method: 'Guzzle' },
    { regex: /(?:new\s+Client\s*\(.*?\)|(?:\$\w+))\s*->\s*(?:get|post|put|patch|delete)\s*\(\s*['"]([^'"]+)['"]/g, method: 'Guzzle' },
    // curl
    { regex: /curl_init\s*\(\s*['"]([^'"]+)['"]/g, method: 'curl' },
    // file_get_contents with http
    { regex: /file_get_contents\s*\(\s*['"]https?:\/\/([^'"]+)['"]/g, method: 'file_get_contents' },
];

const DYNAMIC_PATTERNS: Array<{ regex: RegExp; method: string }> = [
    { regex: /Http\s*::\s*(?:get|post|put|patch|delete)\s*\(\s*(?:\$[\w\[\]'".]+|implode|sprintf|str_replace)[^)]*\)/g, method: 'Http::' },
    { regex: /curl_init\s*\(\s*\$[\w\[\]'"]+/g, method: 'curl' },
];

export function scanRequests(filePath: string, content: string): ExternalRequest[] {
    const results: ExternalRequest[] = [];

    // Static patterns
    for (const { regex, method } of PATTERNS) {
        let m: RegExpExecArray | null;
        regex.lastIndex = 0;
        while ((m = regex.exec(content)) !== null) {
            const url = m[1].startsWith('http') ? m[1] : `https://${m[1]}`;
            results.push({
                url,
                isDynamic: false,
                host: extractHost(url),
                method,
                rawExpression: m[0].slice(0, 100),
                file: filePath,
                line: getLine(content, m.index),
            });
        }
    }

    // Dynamic patterns
    for (const { regex, method } of DYNAMIC_PATTERNS) {
        let m: RegExpExecArray | null;
        regex.lastIndex = 0;
        while ((m = regex.exec(content)) !== null) {
            results.push({
                url: null,
                isDynamic: true,
                host: null,
                method,
                rawExpression: m[0].slice(0, 100),
                file: filePath,
                line: getLine(content, m.index),
            });
        }
    }

    return results;
}
