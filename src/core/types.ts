// ─── Node & Edge Types ───────────────────────────────────────────────────────

export type NodeType =
    | 'route'
    | 'controller'
    | 'method'
    | 'model'
    | 'table'
    | 'query'
    | 'request'
    | 'request-dynamic'
    | 'service'
    | 'event'
    | 'middleware'
    | 'file';

export type EdgeType =
    | 'routesTo'
    | 'calls'
    | 'uses'
    | 'queries'
    | 'requests'
    | 'defines'
    | 'references'
    | 'modelRelation'
    | 'middlewareGuards'
    | 'dispatches'
    | 'injects';

export type Confidence = 'high' | 'medium' | 'low';

export interface AnalysisNode {
    id: string;
    type: NodeType;
    label: string;
    meta: Record<string, unknown>;
    confidence: Confidence;
    // UI state (preserved during merges)
    position?: { x: number; y: number };
}

export interface AnalysisEdge {
    id: string;
    from: string;
    to: string;
    type: EdgeType;
    label: string;
    meta: Record<string, unknown>;
    confidence: Confidence;
}

// ─── Extracted Entities ───────────────────────────────────────────────────────

export interface RouteEntry {
    method: string[];
    path: string;
    controllerClass: string | null;
    controllerMethod: string | null;
    name: string | null;
    middleware: string[];
    prefix: string;
    file: string;
    line: number;
    isResource?: boolean;
    resourceActions?: string[];
}

export interface ControllerEntry {
    fqcn: string;
    className: string;
    methods: string[];
    file: string;
}

export interface ModelEntry {
    fqcn: string;
    className: string;
    tableName: string | null;
    tableInferred: boolean;
    file: string;
}

export interface TableRef {
    tableName: string;
    confidence: Confidence;
    file: string;
    line: number;
    context: string; // code snippet
    method: string; // 'schema' | 'query-builder' | 'raw-sql' | 'model' | 'migration'
}

export interface ExternalRequest {
    url: string | null;
    isDynamic: boolean;
    host: string | null;
    method: string;
    rawExpression: string;
    file: string;
    line: number;
}

// ─── Warnings ─────────────────────────────────────────────────────────────────

export interface AnalysisWarning {
    code: string;
    message: string;
    file?: string;
    details: Record<string, unknown>;
}

// ─── Analysis Result ─────────────────────────────────────────────────────────

export interface AnalysisStats {
    filesScanned: number;
    phpFiles: number;
    routes: number;
    controllers: number;
    models: number;
    tables: number;
    requests: number;
    nodes: number;
    edges: number;
}

export interface AnalysisIndex {
    tables: Record<string, string[]>;
    models: Record<string, string[]>;
    controllers: Record<string, string[]>;
}

export interface AnalysisResult {
    version: '1.0.0';
    generatedAt: string;
    project: { name: string; rootHint: string };
    stats: AnalysisStats;
    nodes: AnalysisNode[];
    edges: AnalysisEdge[];
    index: AnalysisIndex;
    warnings: AnalysisWarning[];
}

// ─── Scan Options ─────────────────────────────────────────────────────────────

export interface ScanOptions {
    scanMigrations: boolean;
    scanEloquent: boolean;
    scanQueryBuilder: boolean;
    scanRawSQL: boolean;
    scanExternalRequests: boolean;
    includeViews: boolean;
}

export const defaultScanOptions: ScanOptions = {
    scanMigrations: true,
    scanEloquent: true,
    scanQueryBuilder: true,
    scanRawSQL: true,
    scanExternalRequests: true,
    includeViews: false,
};

// ─── Worker Messages ──────────────────────────────────────────────────────────



export type WorkerOutput =
    | { type: 'progress'; scanned: number; total: number; currentFile: string }
    | { type: 'complete'; result: AnalysisResult }
    | { type: 'error'; message: string }
    | { type: 'healthResult'; health: ProjectHealth }
    | { type: 'pathsResult'; paths: PathResult[] };

export type WorkerInput =
    | { type?: undefined; files: { path: string; content: string }[]; options: ScanOptions; previousAnalysis?: AnalysisResult }
    | { type: 'computeHealth'; analysis: AnalysisResult }
    | { type: 'computePaths'; sourceId: string; targetId: string; nodes: AnalysisNode[]; edges: AnalysisEdge[] };

// ─── Eloquent Relations ────────────────────────────────────────────────────────

export type EloquentRelationType = 'hasOne' | 'hasMany' | 'belongsTo' | 'belongsToMany' | 'morphTo' | 'morphMany' | 'morphToMany';

export interface EloquentRelation {
    type: EloquentRelationType;
    relatedModel: string; // class name or expression
    relatedFqcn: string | null;
    throughModel?: string;
    confidence: Confidence;
}

// ─── Service Entry ────────────────────────────────────────────────────────────

export interface ServiceEntry {
    fqcn: string;
    className: string;
    methods: string[];
    injectedClasses: string[]; // constructor DI deps
    file: string;
    lineCount: number;
}

// ─── Path Explorer ────────────────────────────────────────────────────────────

export interface PathResult {
    nodes: string[]; // ordered node IDs
    length: number;
}

// ─── Project Health ───────────────────────────────────────────────────────────

export interface ProjectHealth {
    score: number;           // 0–100
    securityScore: number;   // 0–100
    deadCodeRatio: number;   // 0–1
    rawSqlRatio: number;     // 0–1
    middlewareCoverage: number; // 0–1
    relationCompleteness: number; // 0–1
    dynamicRequestRatio: number; // 0–1
    breakdown: {
        label: string;
        score: number;
        detail: string;
    }[];
}

// ─── Insights ─────────────────────────────────────────────────────────────────

export interface TableInsight {
    tableName: string;
    referenceCount: number;
    nodeIds: string[];
    topFiles: string[];
}

export interface ControllerInsight {
    controllerFqcn: string;
    className: string;
    orphanMethods: string[];
    file: string;
}

export interface ModelInsight {
    modelFqcn: string;
    className: string;
    file: string;
}

export interface RawSQLHotspot {
    file: string;
    count: number;
    nodeIds: string[];
}

export interface HostGroup {
    host: string;
    count: number;
    nodeIds: string[];
}

export interface InsightsResult {
    topTables: TableInsight[];
    orphanControllers: ControllerInsight[];
    deadModels: ModelInsight[];
    rawSQLHotspots: RawSQLHotspot[];
    requestsByHost: HostGroup[];
}
