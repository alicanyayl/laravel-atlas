import type { ServiceEntry } from '../../types';

function isServiceFile(filePath: string): boolean {
    const norm = filePath.replace(/\\/g, '/');
    return /\/Services\//.test(norm) || norm.endsWith('Service.php');
}

export function scanServices(filePath: string, content: string): ServiceEntry[] {
    if (!isServiceFile(filePath)) return [];

    const results: ServiceEntry[] = [];
    const nsMatch = content.match(/^namespace\s+([\w\\]+)\s*;/m);
    const namespace = nsMatch ? nsMatch[1] : null;

    const lineCount = content.split('\n').length;

    const classRegex = /class\s+(\w+)(?:\s+extends\s+[\w\\]+)?(?:\s+implements\s+[^{]+)?\s*\{/g;
    let classMatch: RegExpExecArray | null;

    while ((classMatch = classRegex.exec(content)) !== null) {
        const className = classMatch[1];
        const fqcn = namespace ? `${namespace}\\${className}` : className;

        // Extract class body
        const bodyStart = classMatch.index + classMatch[0].length;
        let depth = 1, pos = bodyStart;
        while (pos < content.length && depth > 0) {
            if (content[pos] === '{') depth++;
            if (content[pos] === '}') depth--;
            pos++;
        }
        const body = content.slice(bodyStart, pos - 1);

        // Public methods
        const methods: string[] = [];
        const methodRe = /public\s+function\s+(\w+)\s*\(/g;
        let mm: RegExpExecArray | null;
        while ((mm = methodRe.exec(body)) !== null) {
            if (mm[1] !== '__construct' && mm[1] !== '__destruct') {
                methods.push(mm[1]);
            }
        }

        // Constructor injection: extract type-hinted params
        const ctorMatch = body.match(/public\s+function\s+__construct\s*\(([^)]*)\)/);
        const injectedClasses: string[] = [];
        if (ctorMatch) {
            const params = ctorMatch[1];
            const paramRe = /([\w\\]+)\s+\$\w+/g;
            let pm: RegExpExecArray | null;
            while ((pm = paramRe.exec(params)) !== null) {
                const typeName = pm[1];
                // Skip primitives
                if (!['string', 'int', 'float', 'bool', 'array', 'callable', 'iterable', 'object', 'mixed'].includes(typeName)) {
                    injectedClasses.push(typeName);
                }
            }
        }

        results.push({ fqcn, className, methods, injectedClasses, file: filePath, lineCount });
    }

    return results;
}
