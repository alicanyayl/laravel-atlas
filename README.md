# Laravel Atlas – Static Analysis & Architecture Visualization for Legacy Laravel Applications

 **Laravel Atlas** is a powerful, local-first static analysis and architecture visualization tool designed to help developers understand, audit, and modernize large legacy Laravel / PHP codebases.

It parses your source code entirely in the browser using Web Workers, extracts deep architectural metadata, and visualizes how your application truly works — from routes to database tables.

No backend. No uploads. Fully offline.

---
![laravel-atlas](image.png)
## Why Laravel Atlas Exists

Understanding large, aging Laravel applications is hard.

Developers struggle to:

- Trace which routes affect which database tables  
- Identify dead controllers and unused models  
- Understand service layers and model relationships  
- Detect security gaps and raw SQL risks  
- Safely refactor without breaking production flows  

Laravel Atlas solves this by providing deterministic, interactive architecture visualization and automated legacy intelligence.

---

## 🚀 Core Capabilities

### 🔍 Advanced Laravel Static Analysis

- **Full Architecture Mapping**
  - Routes
  - Controllers
  - Methods
  - Services
  - Models
  - Database Tables
  - Middleware
  - Events
  - External HTTP Requests

- **Eloquent Intelligence**
  - Detects `hasOne`, `hasMany`, `belongsTo`, `belongsToMany`, `morph*`
  - Identifies `SoftDeletes`
  - Flags `Global Scopes`
  - Maps Model → Model relationships

- **Dependency Graph Extraction**
  - `routesTo`
  - `calls`
  - `queries`
  - `middlewareGuards`
  - `dispatches`
  - `injects`
  - `modelRelation`

- **100% Client-Side Parsing**
  - Web Worker powered
  - No source code leaves your machine
  - Safe for private repositories

---

## 📊 Interactive Architecture Visualization

- **Deterministic Node Graph**
  - Powered by `@xyflow/react`
  - Fully stable layout
  - No jitter between scans

- **Focus Modes**
  - Full
  - Focus
  - Upstream
  - Downstream

- **Path Explorer**
  - Trace a database table back to its originating route
  - Find all paths between two nodes
  - Highlight execution chains instantly

- **Heatmap Mode**
  - Visually identify high-impact tables and services
  - Node size scales by usage intensity

---

## 💡 Automated Insights & Legacy Smell Detection

Laravel Atlas doesn’t just show structure — it evaluates it.

### Security Surface Analyzer

- Routes without authentication middleware
- Dynamic HTTP request usage
- Raw SQL injection hotspots
- External endpoints grouped by host

### Dead Code Detection

- Orphan Controllers (not connected to routes)
- Dead Models (never referenced)
- Unreachable methods

### Legacy Risk Zones

- Fat Controllers
- God Services
- Raw SQL heavy files
- DB::table overuse instead of Eloquent

---

## 📈 Project Health Dashboard

Laravel Atlas calculates a composite **Project Health Score (0–100)** based on:

- Security exposure
- Dead code ratio
- Raw SQL usage
- Middleware coverage
- Eloquent relationship completeness

Get an immediate high-level view of technical debt and modernization risk.

---

## 🔐 Fully Local & Offline

- No backend server
- No telemetry
- No network requests
- IndexedDB persistence
- Reopen projects instantly from sidebar

Perfect for auditing confidential or enterprise codebases.

---

## 🛠 Tech Stack

- React 19 + TypeScript
- Vite
- TailwindCSS 4
- shadcn/ui
- React Flow (`@xyflow/react`)
- IndexedDB (`idb`)
- Web Workers for non-blocking static analysis

---

## 📦 Getting Started

```bash
git clone https://github.com/alicanyayl/laravel-atlas
cd laravel-atlas
npm install
npm run dev