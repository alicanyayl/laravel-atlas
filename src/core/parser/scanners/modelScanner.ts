import type { ModelEntry, EloquentRelation, EloquentRelationType } from '../../types';

// Simple English plural inflector for Laravel convention (snake_case plural)
function toSnakePlural(className: string): string {
    const snake = className
        .replace(/([A-Z])/g, (l, i) => (i === 0 ? l : '_' + l))
        .toLowerCase();
    if (snake.endsWith('s') || snake.endsWith('x') || snake.endsWith('z') || snake.endsWith('ch') || snake.endsWith('sh')) {
        return snake + 'es';
    }
    if (snake.endsWith('y') && !/[aeiou]y$/.test(snake)) {
        return snake.slice(0, -1) + 'ies';
    }
    return snake + 's';
}


function extractRelations(classBody: string, namespace: string | null): EloquentRelation[] {
    const relations: EloquentRelation[] = [];
    // Match: return $this->hasMany(Post::class) OR return $this->belongsTo(User::class, 'user_id')
    const relRe = /return\s+\$this->(hasOne|hasMany|belongsTo|belongsToMany|morphTo|morphMany|morphToMany)\s*\(([^;]+?)\)/g;
    let m: RegExpExecArray | null;
    while ((m = relRe.exec(classBody)) !== null) {
        const relType = m[1] as EloquentRelationType;
        const args = m[2].trim();

        // First argument: ClassName::class or $variable
        const classLiteral = args.match(/^([\w\\]+)::class/);
        const isDynamic = !classLiteral && args.startsWith('$');

        const relatedModel = classLiteral ? classLiteral[1].split('\\').pop()! : (isDynamic ? args : '?');
        const relatedFqcn = classLiteral
            ? (classLiteral[1].includes('\\') ? classLiteral[1] : (namespace ? `${namespace}\\${relatedModel}` : relatedModel))
            : null;

        relations.push({
            type: relType,
            relatedModel,
            relatedFqcn,
            confidence: classLiteral ? 'high' : 'low',
        });
    }
    return relations;
}

export interface ModelScanResult extends ModelEntry {
    relations: EloquentRelation[];
    softDeletes: boolean;
    hasGlobalScopes: boolean;
}

export function scanModels(filePath: string, content: string): ModelScanResult[] {
    const results: ModelScanResult[] = [];

    const nsMatch = content.match(/^namespace\s+([\w\\]+)\s*;/m);
    const namespace = nsMatch ? nsMatch[1] : null;

    const classRegex = /class\s+(\w+)\s+extends\s+([\w\\]*Model)\s*(?:implements\s+[^{]+)?\s*\{/g;
    let classMatch: RegExpExecArray | null;

    while ((classMatch = classRegex.exec(content)) !== null) {
        const className = classMatch[1];
        const fqcn = namespace ? `${namespace}\\${className}` : className;

        // Extract class body
        const classBodyStart = classMatch.index + classMatch[0].length;
        let depth = 1, pos = classBodyStart;
        while (pos < content.length && depth > 0) {
            if (content[pos] === '{') depth++;
            if (content[pos] === '}') depth--;
            pos++;
        }
        const classBody = content.slice(classBodyStart, pos - 1);

        // Explicit $table definition
        const tableMatch = classBody.match(/protected\s+\$table\s*=\s*['"]([^'"]+)['"]/);
        const tableName = tableMatch ? tableMatch[1] : null;
        const tableInferred = !tableName;

        // SoftDeletes
        const softDeletes = /use\s+SoftDeletes\b/.test(classBody) || /use\s+[\w\\]*SoftDeletes\b/.test(content.slice(0, classMatch.index));

        // Global scopes
        const hasGlobalScopes = /addGlobalScope\s*\(/.test(classBody) || /booted\s*\(\s*\)/.test(classBody);

        // Eloquent relations
        const relations = extractRelations(classBody, namespace);

        results.push({
            fqcn, className,
            tableName: tableName ?? toSnakePlural(className),
            tableInferred, file: filePath,
            relations, softDeletes, hasGlobalScopes,
        });
    }

    return results;
}
