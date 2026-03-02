import type { WorkerInput, WorkerOutput, ScanOptions, ServiceEntry } from '../../types';
import { scanRoutes } from '../scanners/routeScanner';
import { scanControllers } from '../scanners/controllerScanner';
import { scanModels } from '../scanners/modelScanner';
import { scanDB } from '../scanners/dbScanner';
import { scanRequests } from '../scanners/requestScanner';
import { scanServices } from '../scanners/serviceScanner';
import { buildGraph, mergeAnalysis } from '../builder/buildGraph';
import { computeHealth } from '../../graph/healthEngine';
import { findAllPaths } from '../../graph/pathExplorer';
import type { RouteEntry, ControllerEntry, ModelEntry, TableRef, ExternalRequest } from '../../types';

function shouldScan(path: string, options: ScanOptions): boolean {
    const norm = path.replace(/\\/g, '/');
    if (/\/(vendor|node_modules|storage|bootstrap\/cache)\//.test(norm)) return false;
    if (!options.includeViews && /\/(resources\/views|resources\/js)\//.test(norm)) return false;
    return true;
}

function isRouteFile(path: string): boolean {
    return /\/(routes)\//.test(path.replace(/\\/g, '/'));
}

function isMigrationFile(path: string): boolean {
    return /\/(database\/migrations)\//.test(path.replace(/\\/g, '/'));
}

self.onmessage = (event: MessageEvent<WorkerInput>) => {
    const msg = event.data;

    // ── computeHealth request ──────────────────────────────────────────────────
    if (msg.type === 'computeHealth') {
        try {
            const health = computeHealth(msg.analysis);
            const out: WorkerOutput = { type: 'healthResult', health };
            self.postMessage(out);
        } catch (e) {
            const out: WorkerOutput = { type: 'error', message: String(e) };
            self.postMessage(out);
        }
        return;
    }

    // ── computePaths request ───────────────────────────────────────────────────
    if (msg.type === 'computePaths') {
        try {
            const paths = findAllPaths(msg.nodes, msg.edges, msg.sourceId, msg.targetId, 8);
            const out: WorkerOutput = { type: 'pathsResult', paths };
            self.postMessage(out);
        } catch (e) {
            const out: WorkerOutput = { type: 'error', message: String(e) };
            self.postMessage(out);
        }
        return;
    }

    // ── Full scan request ───────────────────────────────────────────────────────
    const { files, options, previousAnalysis } = msg;

    const routes: RouteEntry[] = [];
    const controllers: ControllerEntry[] = [];
    const models: ModelEntry[] = [];
    const tables: TableRef[] = [];
    const requests: ExternalRequest[] = [];
    const services: ServiceEntry[] = [];

    let scanned = 0;
    const phpFiles = files.filter((f: { path: string; content: string }) => f.path.endsWith('.php'));
    const total = phpFiles.length;

    for (const file of phpFiles) {
        if (!shouldScan(file.path, options)) {
            scanned++;
            continue;
        }

        try {
            const content = file.content;
            const path = file.path;

            // Routes
            if (isRouteFile(path)) {
                routes.push(...scanRoutes(path, content));
            }

            // DB (scan migrations only if toggle enabled)
            if (options.scanMigrations || !isMigrationFile(path)) {
                if (options.scanQueryBuilder || options.scanRawSQL || options.scanMigrations) {
                    tables.push(...scanDB(path, content));
                }
            }

            // Controllers & Models (always scanned from app/)
            controllers.push(...scanControllers(path, content));
            if (options.scanEloquent) {
                models.push(...scanModels(path, content));
            }

            // Services
            services.push(...scanServices(path, content));

            // External requests
            if (options.scanExternalRequests) {
                requests.push(...scanRequests(path, content));
            }
        } catch {
            // Skip files that cause parsing errors (binary, encoding issues, etc.)
        }

        scanned++;

        // Post progress every 20 files
        if (scanned % 20 === 0 || scanned === total) {
            const progressMsg: WorkerOutput = { type: 'progress', scanned, total, currentFile: file.path };
            self.postMessage(progressMsg);
        }
    }

    // Derive project name from root hint
    const projectName = files[0]?.path.split(/[\\\/]/)[0] ?? 'project';

    const freshResult = buildGraph(
        { routes, controllers, models, tables, requests, services, projectName, filesScanned: files.length, phpFiles: phpFiles.length },
        previousAnalysis
    );

    const finalResult = previousAnalysis
        ? mergeAnalysis(previousAnalysis, freshResult)
        : freshResult;

    const done: WorkerOutput = { type: 'complete', result: finalResult };
    self.postMessage(done);
};
