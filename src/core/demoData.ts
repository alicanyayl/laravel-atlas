import type { AnalysisResult } from './types';

/** A comprehensive demo dataset covering every feature in the app */
export const demoData: AnalysisResult = {
    version: '1.0.0',
    generatedAt: '2026-01-01T00:00:00.000Z',
    project: { name: 'demo-laravel-app', rootHint: 'routes' },
    stats: {
        filesScanned: 42,
        phpFiles: 36,
        routes: 12,
        controllers: 5,
        models: 6,
        tables: 8,
        requests: 4,
        nodes: 48,
        edges: 38,
    },
    nodes: [
        // Routes
        { id: 'route:get:/', type: 'route', label: 'GET /', meta: { method: ['GET'], path: '/', file: 'routes/web.php', line: 5, middleware: ['web'] }, confidence: 'high' },
        { id: 'route:get:/users', type: 'route', label: 'GET /users', meta: { method: ['GET'], path: '/users', file: 'routes/web.php', line: 10, middleware: ['web', 'auth'] }, confidence: 'high' },
        { id: 'route:post:/users', type: 'route', label: 'POST /users', meta: { method: ['POST'], path: '/users', file: 'routes/web.php', line: 11, middleware: ['web', 'auth'] }, confidence: 'high' },
        { id: 'route:get:/users/{id}', type: 'route', label: 'GET /users/{id}', meta: { method: ['GET'], path: '/users/{id}', file: 'routes/web.php', line: 12, middleware: ['web', 'auth'] }, confidence: 'high' },
        { id: 'route:put:/users/{id}', type: 'route', label: 'PUT /users/{id}', meta: { method: ['PUT'], path: '/users/{id}', file: 'routes/web.php', line: 13, isResource: true }, confidence: 'high' },
        { id: 'route:delete:/users/{id}', type: 'route', label: 'DELETE /users/{id}', meta: { method: ['DELETE'], path: '/users/{id}', file: 'routes/web.php', line: 14, isResource: true }, confidence: 'high' },
        { id: 'route:get:/api/orders', type: 'route', label: 'GET /api/orders', meta: { method: ['GET'], path: '/api/orders', file: 'routes/api.php', line: 8, middleware: ['api', 'auth:sanctum'] }, confidence: 'high' },
        { id: 'route:post:/api/orders', type: 'route', label: 'POST /api/orders', meta: { method: ['POST'], path: '/api/orders', file: 'routes/api.php', line: 9, middleware: ['api', 'auth:sanctum'] }, confidence: 'high' },
        // Controllers
        { id: 'controller:app\\http\\controllers\\homecontroller', type: 'controller', label: 'HomeController', meta: { fqcn: 'App\\Http\\Controllers\\HomeController', file: 'app/Http/Controllers/HomeController.php' }, confidence: 'high' },
        { id: 'controller:app\\http\\controllers\\usercontroller', type: 'controller', label: 'UserController', meta: { fqcn: 'App\\Http\\Controllers\\UserController', file: 'app/Http/Controllers/UserController.php' }, confidence: 'high' },
        { id: 'controller:app\\http\\controllers\\ordercontroller', type: 'controller', label: 'OrderController', meta: { fqcn: 'App\\Http\\Controllers\\OrderController', file: 'app/Http/Controllers/OrderController.php' }, confidence: 'high' },
        { id: 'controller:app\\http\\controllers\\admincontroller', type: 'controller', label: 'AdminController', meta: { fqcn: 'App\\Http\\Controllers\\AdminController', file: 'app/Http/Controllers/AdminController.php' }, confidence: 'high' },
        // Orphan controller (no route points to it)
        { id: 'controller:app\\http\\controllers\\legacycontroller', type: 'controller', label: 'LegacyController', meta: { fqcn: 'App\\Http\\Controllers\\LegacyController', file: 'app/Http/Controllers/LegacyController.php' }, confidence: 'high' },
        // Methods
        { id: 'method:app\\http\\controllers\\homecontroller@index', type: 'method', label: 'HomeController::index', meta: { fqcn: 'App\\Http\\Controllers\\HomeController', method: 'index', file: 'app/Http/Controllers/HomeController.php' }, confidence: 'high' },
        { id: 'method:app\\http\\controllers\\usercontroller@index', type: 'method', label: 'UserController::index', meta: { fqcn: 'App\\Http\\Controllers\\UserController', method: 'index', file: 'app/Http/Controllers/UserController.php' }, confidence: 'high' },
        { id: 'method:app\\http\\controllers\\usercontroller@store', type: 'method', label: 'UserController::store', meta: { fqcn: 'App\\Http\\Controllers\\UserController', method: 'store', file: 'app/Http/Controllers/UserController.php' }, confidence: 'high' },
        { id: 'method:app\\http\\controllers\\usercontroller@show', type: 'method', label: 'UserController::show', meta: { fqcn: 'App\\Http\\Controllers\\UserController', method: 'show', file: 'app/Http/Controllers/UserController.php' }, confidence: 'high' },
        { id: 'method:app\\http\\controllers\\usercontroller@update', type: 'method', label: 'UserController::update', meta: { fqcn: 'App\\Http\\Controllers\\UserController', method: 'update', file: 'app/Http/Controllers/UserController.php' }, confidence: 'high' },
        { id: 'method:app\\http\\controllers\\usercontroller@destroy', type: 'method', label: 'UserController::destroy', meta: { fqcn: 'App\\Http\\Controllers\\UserController', method: 'destroy', file: 'app/Http/Controllers/UserController.php' }, confidence: 'high' },
        { id: 'method:app\\http\\controllers\\ordercontroller@index', type: 'method', label: 'OrderController::index', meta: { fqcn: 'App\\Http\\Controllers\\OrderController', method: 'index', file: 'app/Http/Controllers/OrderController.php' }, confidence: 'high' },
        { id: 'method:app\\http\\controllers\\ordercontroller@store', type: 'method', label: 'OrderController::store', meta: { fqcn: 'App\\Http\\Controllers\\OrderController', method: 'store', file: 'app/Http/Controllers/OrderController.php' }, confidence: 'high' },
        { id: 'method:app\\http\\controllers\\legacycontroller@handle', type: 'method', label: 'LegacyController::handle', meta: { fqcn: 'App\\Http\\Controllers\\LegacyController', method: 'handle', file: 'app/Http/Controllers/LegacyController.php' }, confidence: 'high' },
        // Models
        { id: 'model:app\\models\\user', type: 'model', label: 'User', meta: { fqcn: 'App\\Models\\User', file: 'app/Models/User.php', tableName: 'users', tableInferred: false }, confidence: 'high' },
        { id: 'model:app\\models\\order', type: 'model', label: 'Order', meta: { fqcn: 'App\\Models\\Order', file: 'app/Models/Order.php', tableName: 'orders', tableInferred: false }, confidence: 'high' },
        { id: 'model:app\\models\\product', type: 'model', label: 'Product', meta: { fqcn: 'App\\Models\\Product', file: 'app/Models/Product.php', tableName: 'products', tableInferred: false }, confidence: 'high' },
        { id: 'model:app\\models\\invoice', type: 'model', label: 'Invoice', meta: { fqcn: 'App\\Models\\Invoice', file: 'app/Models/Invoice.php', tableName: 'billing_invoices', tableInferred: false }, confidence: 'high' },
        // Dead Model (no incoming usage edges)
        { id: 'model:app\\models\\archivedreport', type: 'model', label: 'ArchivedReport', meta: { fqcn: 'App\\Models\\ArchivedReport', file: 'app/Models/ArchivedReport.php', tableName: 'archived_reports', tableInferred: false }, confidence: 'high' },
        // Tables
        { id: 'table:users', type: 'table', label: 'users', meta: { method: 'migration', file: 'database/migrations/create_users_table.php' }, confidence: 'high' },
        { id: 'table:orders', type: 'table', label: 'orders', meta: { method: 'migration', file: 'database/migrations/create_orders_table.php' }, confidence: 'high' },
        { id: 'table:products', type: 'table', label: 'products', meta: { method: 'migration', file: 'database/migrations/create_products_table.php' }, confidence: 'high' },
        { id: 'table:billing_invoices', type: 'table', label: 'billing_invoices', meta: { method: 'model', file: 'app/Models/Invoice.php' }, confidence: 'high' },
        { id: 'table:order_items', type: 'table', label: 'order_items', meta: { method: 'query-builder', file: 'app/Http/Controllers/OrderController.php' }, confidence: 'high' },
        { id: 'table:sessions', type: 'table', label: 'sessions', meta: { method: 'raw-sql', file: 'app/Http/Controllers/AdminController.php' }, confidence: 'medium' },
        { id: 'table:archived_reports', type: 'table', label: 'archived_reports', meta: { method: 'model', file: 'app/Models/ArchivedReport.php' }, confidence: 'high' },
        // External Requests
        { id: 'request:1a2b3c4d', type: 'request', label: 'POST api.stripe.com', meta: { url: 'https://api.stripe.com/v1/charges', host: 'api.stripe.com', method: 'Http::', rawExpression: "Http::post('https://api.stripe.com/v1/charges'", file: 'app/Services/PaymentService.php', line: 42, isDynamic: false }, confidence: 'high' },
        { id: 'request:2b3c4d5e', type: 'request', label: 'GET api.mailchimp.com', meta: { url: 'https://api.mailchimp.com/v3/lists', host: 'api.mailchimp.com', method: 'Guzzle', rawExpression: "new Client()->get('https://api.mailchimp.com/v3/lists'", file: 'app/Services/NewsletterService.php', line: 28, isDynamic: false }, confidence: 'high' },
        { id: 'request:dynamic:3c4d5e6f', type: 'request-dynamic', label: 'Dynamic Http:: (PaymentService.php)', meta: { url: null, host: null, method: 'Http::', rawExpression: 'Http::post($this->webhookUrl, $payload', file: 'app/Services/PaymentService.php', line: 67, isDynamic: true }, confidence: 'low' },
        { id: 'request:4d5e6f7a', type: 'request', label: 'POST hooks.slack.com', meta: { url: 'https://hooks.slack.com/services/T00/B00/XXXX', host: 'hooks.slack.com', method: 'Http::', rawExpression: "Http::post('https://hooks.slack.com/services/", file: 'app/Services/NotificationService.php', line: 15, isDynamic: false }, confidence: 'high' },
    ],
    edges: [
        // Routes to Methods
        { id: 'edge:routesTo:route:get:/:method:app\\http\\controllers\\homecontroller@index', from: 'route:get:/', to: 'method:app\\http\\controllers\\homecontroller@index', type: 'routesTo', label: 'routes to', meta: {}, confidence: 'high' },
        { id: 'edge:routesTo:route:get:/users:method:app\\http\\controllers\\usercontroller@index', from: 'route:get:/users', to: 'method:app\\http\\controllers\\usercontroller@index', type: 'routesTo', label: 'routes to', meta: {}, confidence: 'high' },
        { id: 'edge:routesTo:route:post:/users:method:app\\http\\controllers\\usercontroller@store', from: 'route:post:/users', to: 'method:app\\http\\controllers\\usercontroller@store', type: 'routesTo', label: 'routes to', meta: {}, confidence: 'high' },
        { id: 'edge:routesTo:route:get:/users/{id}:method:app\\http\\controllers\\usercontroller@show', from: 'route:get:/users/{id}', to: 'method:app\\http\\controllers\\usercontroller@show', type: 'routesTo', label: 'routes to', meta: {}, confidence: 'high' },
        { id: 'edge:routesTo:route:put:/users/{id}:method:app\\http\\controllers\\usercontroller@update', from: 'route:put:/users/{id}', to: 'method:app\\http\\controllers\\usercontroller@update', type: 'routesTo', label: 'routes to', meta: {}, confidence: 'high' },
        { id: 'edge:routesTo:route:delete:/users/{id}:method:app\\http\\controllers\\usercontroller@destroy', from: 'route:delete:/users/{id}', to: 'method:app\\http\\controllers\\usercontroller@destroy', type: 'routesTo', label: 'routes to', meta: {}, confidence: 'high' },
        { id: 'edge:routesTo:route:get:/api/orders:method:app\\http\\controllers\\ordercontroller@index', from: 'route:get:/api/orders', to: 'method:app\\http\\controllers\\ordercontroller@index', type: 'routesTo', label: 'routes to', meta: {}, confidence: 'high' },
        { id: 'edge:routesTo:route:post:/api/orders:method:app\\http\\controllers\\ordercontroller@store', from: 'route:post:/api/orders', to: 'method:app\\http\\controllers\\ordercontroller@store', type: 'routesTo', label: 'routes to', meta: {}, confidence: 'high' },
        // Controllers has-method edges
        { id: 'edge:calls:controller:app\\http\\controllers\\homecontroller:method:app\\http\\controllers\\homecontroller@index', from: 'controller:app\\http\\controllers\\homecontroller', to: 'method:app\\http\\controllers\\homecontroller@index', type: 'calls', label: 'has method', meta: {}, confidence: 'high' },
        { id: 'edge:calls:controller:app\\http\\controllers\\usercontroller:method:app\\http\\controllers\\usercontroller@index', from: 'controller:app\\http\\controllers\\usercontroller', to: 'method:app\\http\\controllers\\usercontroller@index', type: 'calls', label: 'has method', meta: {}, confidence: 'high' },
        { id: 'edge:calls:controller:app\\http\\controllers\\usercontroller:method:app\\http\\controllers\\usercontroller@store', from: 'controller:app\\http\\controllers\\usercontroller', to: 'method:app\\http\\controllers\\usercontroller@store', type: 'calls', label: 'has method', meta: {}, confidence: 'high' },
        { id: 'edge:calls:controller:app\\http\\controllers\\usercontroller:method:app\\http\\controllers\\usercontroller@show', from: 'controller:app\\http\\controllers\\usercontroller', to: 'method:app\\http\\controllers\\usercontroller@show', type: 'calls', label: 'has method', meta: {}, confidence: 'high' },
        { id: 'edge:calls:controller:app\\http\\controllers\\usercontroller:method:app\\http\\controllers\\usercontroller@update', from: 'controller:app\\http\\controllers\\usercontroller', to: 'method:app\\http\\controllers\\usercontroller@update', type: 'calls', label: 'has method', meta: {}, confidence: 'high' },
        { id: 'edge:calls:controller:app\\http\\controllers\\usercontroller:method:app\\http\\controllers\\usercontroller@destroy', from: 'controller:app\\http\\controllers\\usercontroller', to: 'method:app\\http\\controllers\\usercontroller@destroy', type: 'calls', label: 'has method', meta: {}, confidence: 'high' },
        { id: 'edge:calls:controller:app\\http\\controllers\\ordercontroller:method:app\\http\\controllers\\ordercontroller@index', from: 'controller:app\\http\\controllers\\ordercontroller', to: 'method:app\\http\\controllers\\ordercontroller@index', type: 'calls', label: 'has method', meta: {}, confidence: 'high' },
        { id: 'edge:calls:controller:app\\http\\controllers\\ordercontroller:method:app\\http\\controllers\\ordercontroller@store', from: 'controller:app\\http\\controllers\\ordercontroller', to: 'method:app\\http\\controllers\\ordercontroller@store', type: 'calls', label: 'has method', meta: {}, confidence: 'high' },
        { id: 'edge:calls:controller:app\\http\\controllers\\legacycontroller:method:app\\http\\controllers\\legacycontroller@handle', from: 'controller:app\\http\\controllers\\legacycontroller', to: 'method:app\\http\\controllers\\legacycontroller@handle', type: 'calls', label: 'has method', meta: {}, confidence: 'high' },
        // Model → Table
        { id: 'edge:queries:model:app\\models\\user:table:users', from: 'model:app\\models\\user', to: 'table:users', type: 'queries', label: 'queries', meta: {}, confidence: 'high' },
        { id: 'edge:queries:model:app\\models\\order:table:orders', from: 'model:app\\models\\order', to: 'table:orders', type: 'queries', label: 'queries', meta: {}, confidence: 'high' },
        { id: 'edge:queries:model:app\\models\\product:table:products', from: 'model:app\\models\\product', to: 'table:products', type: 'queries', label: 'queries', meta: {}, confidence: 'high' },
        { id: 'edge:queries:model:app\\models\\invoice:table:billing_invoices', from: 'model:app\\models\\invoice', to: 'table:billing_invoices', type: 'queries', label: 'queries (custom $table)', meta: {}, confidence: 'high' },
        { id: 'edge:queries:model:app\\models\\archivedreport:table:archived_reports', from: 'model:app\\models\\archivedreport', to: 'table:archived_reports', type: 'queries', label: 'queries', meta: {}, confidence: 'high' },
        // Method uses Model
        { id: 'edge:uses:method:app\\http\\controllers\\usercontroller@index:model:app\\models\\user', from: 'method:app\\http\\controllers\\usercontroller@index', to: 'model:app\\models\\user', type: 'uses', label: 'uses', meta: {}, confidence: 'high' },
        { id: 'edge:uses:method:app\\http\\controllers\\usercontroller@store:model:app\\models\\user', from: 'method:app\\http\\controllers\\usercontroller@store', to: 'model:app\\models\\user', type: 'uses', label: 'uses', meta: {}, confidence: 'high' },
        { id: 'edge:uses:method:app\\http\\controllers\\ordercontroller@index:model:app\\models\\order', from: 'method:app\\http\\controllers\\ordercontroller@index', to: 'model:app\\models\\order', type: 'uses', label: 'uses', meta: {}, confidence: 'high' },
        { id: 'edge:uses:method:app\\http\\controllers\\ordercontroller@store:model:app\\models\\order', from: 'method:app\\http\\controllers\\ordercontroller@store', to: 'model:app\\models\\order', type: 'uses', label: 'uses', meta: {}, confidence: 'high' },
        // Raw SQL join reference (medium confidence)
        { id: 'edge:queries:method:app\\http\\controllers\\ordercontroller@index:table:order_items', from: 'method:app\\http\\controllers\\ordercontroller@index', to: 'table:order_items', type: 'queries', label: 'raw SQL join', meta: { rawSQL: true }, confidence: 'medium' },
        // Admin raw SQL (low/medium)
        { id: 'edge:queries:controller:app\\http\\controllers\\admincontroller:table:sessions', from: 'controller:app\\http\\controllers\\admincontroller', to: 'table:sessions', type: 'queries', label: 'raw SQL', meta: { rawSQL: true }, confidence: 'medium' },
        // External request edges
        { id: 'edge:requests:method:app\\http\\controllers\\ordercontroller@store:request:1a2b3c4d', from: 'method:app\\http\\controllers\\ordercontroller@store', to: 'request:1a2b3c4d', type: 'requests', label: 'external request', meta: {}, confidence: 'high' },
        { id: 'edge:requests:method:app\\http\\controllers\\usercontroller@store:request:2b3c4d5e', from: 'method:app\\http\\controllers\\usercontroller@store', to: 'request:2b3c4d5e', type: 'requests', label: 'external request', meta: {}, confidence: 'high' },
        { id: 'edge:requests:method:app\\http\\controllers\\ordercontroller@store:request:dynamic:3c4d5e6f', from: 'method:app\\http\\controllers\\ordercontroller@store', to: 'request:dynamic:3c4d5e6f', type: 'requests', label: 'dynamic request', meta: {}, confidence: 'low' },
    ],
    index: {
        tables: {
            users: ['table:users'],
            orders: ['table:orders'],
            products: ['table:products'],
            billing_invoices: ['table:billing_invoices'],
            order_items: ['table:order_items'],
            sessions: ['table:sessions'],
            archived_reports: ['table:archived_reports'],
        },
        models: {
            User: ['model:app\\models\\user'],
            Order: ['model:app\\models\\order'],
            Product: ['model:app\\models\\product'],
            Invoice: ['model:app\\models\\invoice'],
            ArchivedReport: ['model:app\\models\\archivedreport'],
        },
        controllers: {
            HomeController: ['controller:app\\http\\controllers\\homecontroller'],
            UserController: ['controller:app\\http\\controllers\\usercontroller'],
            OrderController: ['controller:app\\http\\controllers\\ordercontroller'],
            AdminController: ['controller:app\\http\\controllers\\admincontroller'],
            LegacyController: ['controller:app\\http\\controllers\\legacycontroller'],
        },
    },
    warnings: [
        { code: 'RAW_SQL_LOW_CONFIDENCE', message: 'Raw SQL found in AdminController; table names extracted with medium confidence.', file: 'app/Http/Controllers/AdminController.php', details: {} },
        { code: 'DYNAMIC_REQUEST', message: 'Dynamic URL found; host cannot be resolved statically.', file: 'app/Services/PaymentService.php', details: { expression: 'Http::post($this->webhookUrl' } },
    ],
};
