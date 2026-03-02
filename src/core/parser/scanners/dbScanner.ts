import type { TableRef, Confidence } from '../../types';

// Patterns for table extraction
const PATTERNS: Array<{ regex: RegExp; method: string; confidence: Confidence }> = [
    // Schema definitions (migrations)
    { regex: /Schema\s*::\s*(?:create|table|drop|rename|dropIfExists)\s*\(\s*['"]([^'"]+)['"]/g, method: 'migration', confidence: 'high' },
    // DB::table / DB::from
    { regex: /DB\s*::\s*table\s*\(\s*['"]([^'"]+)['"]/g, method: 'query-builder', confidence: 'high' },
    { regex: /->from\s*\(\s*['"]([^'"]+)['"]/g, method: 'query-builder', confidence: 'high' },
    // Joins
    { regex: /->(?:join|leftJoin|rightJoin|crossJoin)\s*\(\s*['"]([^'"]+)['"]/g, method: 'query-builder', confidence: 'high' },
    // Eloquent model $table
    { regex: /protected\s+\$table\s*=\s*['"]([^'"]+)['"]/g, method: 'model', confidence: 'high' },
    // Raw SQL via DB::select, DB::statement
    { regex: /DB\s*::\s*(?:select|statement|insert|update|delete)\s*\(\s*['"]([^'"]+)['"]/g, method: 'raw-sql', confidence: 'medium' },
    // whereRaw, havingRaw, orderByRaw
    { regex: /->(?:whereRaw|havingRaw|orderByRaw|selectRaw)\s*\(\s*['"]([^'"]+)['"]/g, method: 'raw-sql', confidence: 'medium' },
    // foreignId('x')->constrained('table')
    { regex: /->constrained\s*\(\s*['"]([^'"]+)['"]/g, method: 'migration', confidence: 'high' },
];

// Raw SQL table extraction patterns  
const RAW_SQL_TABLE_PATTERNS = [
    /\bfrom\s+`?(\w+)`?/gi,
    /\bjoin\s+`?(\w+)`?/gi,
    /\bupdate\s+`?(\w+)`?\s+set/gi,
    /\binsert\s+into\s+`?(\w+)`?/gi,
    /\bdelete\s+from\s+`?(\w+)`?/gi,
];

export function scanDB(filePath: string, content: string): TableRef[] {
    const results: TableRef[] = [];
    const lines = content.split('\n');

    function getLine(index: number): number {
        return content.slice(0, index).split('\n').length;
    }

    function getContext(line: number): string {
        const lineContent = lines[line - 1] ?? '';
        return lineContent.trim().slice(0, 120);
    }

    for (const { regex, method, confidence } of PATTERNS) {
        let m: RegExpExecArray | null;
        regex.lastIndex = 0;
        while ((m = regex.exec(content)) !== null) {
            const rawTable = m[1];
            // For raw SQL patterns, attempt to extract tables from the SQL string
            if (method === 'raw-sql') {
                const line = getLine(m.index);
                const ctx = getContext(line);
                for (const rawPat of RAW_SQL_TABLE_PATTERNS) {
                    rawPat.lastIndex = 0;
                    let rm: RegExpExecArray | null;
                    while ((rm = rawPat.exec(rawTable)) !== null) {
                        const tbl = rm[1];
                        if (tbl && tbl.length > 1 && !isReservedWord(tbl)) {
                            results.push({ tableName: tbl.toLowerCase(), confidence: 'medium', file: filePath, line, context: ctx, method });
                        }
                    }
                }
            } else if (rawTable && !isReservedWord(rawTable)) {
                const line = getLine(m.index);
                const ctx = getContext(line);
                results.push({ tableName: rawTable.toLowerCase(), confidence, file: filePath, line, context: ctx, method });
            }
        }
    }

    // Dynamic table references (low confidence) - e.g. DB::table($table)
    const dynamicPattern = /DB\s*::\s*table\s*\(\s*\$(\w+)\s*\)/g;
    let dm: RegExpExecArray | null;
    while ((dm = dynamicPattern.exec(content)) !== null) {
        const line = getLine(dm.index);
        results.push({
            tableName: `$${dm[1]}`, confidence: 'low',
            file: filePath, line, context: getContext(line), method: 'query-builder'
        });
    }

    return results;
}

const RESERVED = new Set(['select', 'where', 'set', 'null', 'true', 'false', 'and', 'or', 'not', 'in', 'on', 'as']);
function isReservedWord(word: string): boolean {
    return RESERVED.has(word.toLowerCase()) || word.length <= 1;
}
