import type { RouteEntry } from '../../types';

const RESOURCE_ACTIONS = ['index', 'create', 'store', 'show', 'edit', 'update', 'destroy'];
const API_RESOURCE_ACTIONS = ['index', 'store', 'show', 'update', 'destroy'];

interface RouteContext {
    prefix: string;
    middleware: string[];
    controllerClass: string | null;
    name: string;
}

function mergeContexts(stack: RouteContext[]): RouteContext {
    return stack.reduce<RouteContext>(
        (acc, ctx) => ({
            prefix: [acc.prefix, ctx.prefix].filter(Boolean).join('/').replace(/\/+/g, '/'),
            middleware: [...acc.middleware, ...ctx.middleware],
            controllerClass: ctx.controllerClass || acc.controllerClass,
            name: [acc.name, ctx.name].filter(Boolean).join('.'),
        }),
        { prefix: '', middleware: [], controllerClass: null, name: '' }
    );
}

function extractString(src: string): string | null {
    const m = src.match(/['"]([^'"]+)['"]/);
    return m ? m[1] : null;
}

function extractClassName(src: string): string | null {
    // FooController::class  OR  'FooController'  OR  "FooController"
    const cls = src.match(/(\w+)::class/)?.[1] ?? extractString(src);
    return cls || null;
}

function normalizeUrl(u: string): string {
    return u.replace(/\/+/g, '/').replace(/\/$/, '') || '/';
}

/** Parse Route::middleware([...])->group(), Route::prefix(..)->group(), etc. */
function parseAttributes(attrChain: string): Partial<RouteContext> {
    const ctx: Partial<RouteContext> = {};
    // prefix
    const prefixMatch = attrChain.match(/->prefix\s*\(\s*['"]([^'"]+)['"]\s*\)/);
    if (prefixMatch) ctx.prefix = prefixMatch[1];
    // middleware
    const mwMatch = attrChain.match(/->middleware\s*\(\s*(\[[^\]]*\]|['"][^'"]*['"])\s*\)/);
    if (mwMatch) {
        const raw = mwMatch[1];
        ctx.middleware = [...raw.matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1]);
    }
    // controller
    const ctrlMatch = attrChain.match(/->controller\s*\(\s*(\w+)::class\s*\)/);
    if (ctrlMatch) ctx.controllerClass = ctrlMatch[1];
    // name prefix
    const nameMatch = attrChain.match(/->name\s*\(\s*['"]([^'"]+)['"]\s*\)/);
    if (nameMatch) ctx.name = nameMatch[1];
    return ctx;
}

export function scanRoutes(filePath: string, content: string): RouteEntry[] {
    const results: RouteEntry[] = [];

    // Remove PHP comments
    const cleaned = content
        .replace(/\/\/[^\n]*/g, '')
        .replace(/\/\*[\s\S]*?\*\//g, '');

    // ── Group blocks ──────────────────────────────────────────────────────────
    // We do a simple stack-push when we see Route::…→group(function() {
    // This regex finds the chain before ->group(
    const lines = cleaned.split('\n');

    // Build a context stack by scanning for Route:: chains ending in ->group(
    // and track brace depth to know when the group ends.
    // We'll collect all routes with their inferred context.

    interface GroupFrame {
        ctx: RouteContext;
        depth: number; // brace depth when this group opened
    }
    const stack: GroupFrame[] = [];
    const ctxStack: RouteContext[] = [];
    let braceDepth = 0;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const lineNum = i + 1;

        // track brace depth
        for (const ch of line) {
            if (ch === '{') braceDepth++;
            if (ch === '}') {
                braceDepth--;
                // pop group if depth drops below its open depth
                while (stack.length && braceDepth < stack[stack.length - 1].depth) {
                    stack.pop();
                    ctxStack.pop();
                }
            }
        }

        // ── Route::group / chained ->group() ─────────────────────────────────
        const groupMatch = line.match(
            /Route\s*::(group|middleware|prefix|controller|name)\s*\((.+?)(?:->group\s*\(|\{)/
        );
        if (groupMatch || line.match(/->(?:group)\s*\(\s*function/)) {
            // Extract the chain attributes
            const chain = line.match(/Route\s*::(.+?)->group/)?.[0] ?? '';
            const attrs = parseAttributes(`->${chain}`);
            const mergedCtx = mergeContexts(ctxStack);
            const newCtx: RouteContext = {
                prefix: [mergedCtx.prefix, attrs.prefix ?? ''].filter(Boolean).join('/'),
                middleware: [...mergedCtx.middleware, ...(attrs.middleware ?? [])],
                controllerClass: attrs.controllerClass ?? mergedCtx.controllerClass,
                name: [mergedCtx.name, attrs.name ?? ''].filter(Boolean).join('.'),
            };
            stack.push({ ctx: newCtx, depth: braceDepth });
            ctxStack.push(newCtx);
            continue;
        }

        const currentCtx = mergeContexts(ctxStack);

        // ── Route::resource / apiResource ────────────────────────────────────
        const resourceMatch = line.match(
            /Route\s*::(resource|apiResource)\s*\(\s*['"]([^'"]+)['"]\s*,\s*([^,)]+)/
        );
        if (resourceMatch) {
            const [, type, path, ctrl] = resourceMatch;
            const actions = type === 'apiResource' ? API_RESOURCE_ACTIONS : RESOURCE_ACTIONS;
            const ctrlClass = extractClassName(ctrl) ?? currentCtx.controllerClass ?? null;
            const fullPath = normalizeUrl([currentCtx.prefix, path].join('/'));
            for (const action of actions) {
                results.push({
                    method: [action === 'index' || action === 'create' ? 'GET' : action === 'store' ? 'POST' : action === 'destroy' ? 'DELETE' : 'PUT'],
                    path: fullPath,
                    controllerClass: ctrlClass,
                    controllerMethod: action,
                    name: currentCtx.name ? `${currentCtx.name}.${action}` : null,
                    middleware: currentCtx.middleware,
                    prefix: currentCtx.prefix,
                    file: filePath,
                    line: lineNum,
                    isResource: true,
                    resourceActions: actions,
                });
            }
            continue;
        }

        // ── Route::match / any / get / post / put / patch / delete / options ─
        const verbMatch = line.match(
            /Route\s*::(get|post|put|patch|delete|options|any|match)\s*\(([^)]+)\)/
        );
        if (verbMatch) {
            const [, verb, args] = verbMatch;
            const parts = args.split(',').map((s) => s.trim());
            let methods: string[];
            let pathArg: string;
            let handlerArg: string;

            if (verb === 'match') {
                // Route::match(['GET','POST'], '/path', ...)
                const methodsMatch = args.match(/\[([^\]]+)\]/);
                methods = methodsMatch
                    ? [...methodsMatch[1].matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1].toUpperCase())
                    : ['GET'];
                pathArg = parts[1] ?? '';
                handlerArg = parts.slice(2).join(',');
            } else if (verb === 'any') {
                methods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'];
                pathArg = parts[0] ?? '';
                handlerArg = parts.slice(1).join(',');
            } else {
                methods = [verb.toUpperCase()];
                pathArg = parts[0] ?? '';
                handlerArg = parts.slice(1).join(',');
            }

            const rawPath = extractString(pathArg) ?? pathArg.replace(/['"]/g, '').trim();
            const fullPath = normalizeUrl([currentCtx.prefix, rawPath].join('/'));

            // Handler: [FooController::class, 'method'] OR 'FooController@method'
            let ctrlClass: string | null = currentCtx.controllerClass;
            let ctrlMethod: string | null = null;

            const arrayHandlerMatch = handlerArg.match(/\[([^\]]+)\]/);
            if (arrayHandlerMatch) {
                const items = arrayHandlerMatch[1].split(',').map((s) => s.trim());
                ctrlClass = extractClassName(items[0]) ?? ctrlClass;
                ctrlMethod = items[1] != null ? extractString(items[1]) : null;
            } else {
                const atHandler = extractString(handlerArg);
                if (atHandler?.includes('@')) {
                    const [cls, mth] = atHandler.split('@');
                    ctrlClass = cls;
                    ctrlMethod = mth;
                }
            }

            // ->name() on same line
            const nameOnLine = line.match(/->name\s*\(\s*['"]([^'"]+)['"]\s*\)/)?.[1];
            // ->middleware() on same line
            const mwOnLine = line.match(/->middleware\s*\(\s*(\[[^\]]*\]|['"][^'"]*['"])\s*\)/);
            const extraMw = mwOnLine
                ? [...mwOnLine[1].matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1])
                : [];

            results.push({
                method: methods,
                path: fullPath,
                controllerClass: ctrlClass,
                controllerMethod: ctrlMethod,
                name: nameOnLine
                    ? [currentCtx.name, nameOnLine].filter(Boolean).join('.')
                    : currentCtx.name || null,
                middleware: [...currentCtx.middleware, ...extraMw],
                prefix: currentCtx.prefix,
                file: filePath,
                line: lineNum,
            });
        }
    }

    return results;
}
