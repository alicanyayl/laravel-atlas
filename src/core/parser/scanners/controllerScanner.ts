import type { ControllerEntry } from '../../types';

export function scanControllers(filePath: string, content: string): ControllerEntry[] {
    const results: ControllerEntry[] = [];

    // Extract namespace
    const nsMatch = content.match(/^namespace\s+([\w\\]+)\s*;/m);
    const namespace = nsMatch ? nsMatch[1] : null;

    // Extract all class declarations that extend something (Controller, ResourceController, etc.)
    const classRegex = /class\s+(\w+)\s+extends\s+[\w\\]+(?:\s+implements\s+[\w,\s\\]+)?\s*\{/g;
    let classMatch;

    while ((classMatch = classRegex.exec(content)) !== null) {
        const className = classMatch[1];
        // Only include classes that look like controllers
        if (!className.endsWith('Controller') && !filePath.includes('Controller')) continue;

        const fqcn = namespace ? `${namespace}\\${className}` : className;

        // Find the class body – scan for public methods
        const classBodyStart = classMatch.index + classMatch[0].length;
        let depth = 1;
        let pos = classBodyStart;
        while (pos < content.length && depth > 0) {
            if (content[pos] === '{') depth++;
            if (content[pos] === '}') depth--;
            pos++;
        }
        const classBody = content.slice(classBodyStart, pos - 1);

        // Extract public method names
        const methodRegex = /public\s+function\s+(\w+)\s*\(/g;
        const methods: string[] = [];
        let mMatch;
        while ((mMatch = methodRegex.exec(classBody)) !== null) {
            methods.push(mMatch[1]);
        }

        results.push({ fqcn, className, methods, file: filePath });
    }

    return results;
}
