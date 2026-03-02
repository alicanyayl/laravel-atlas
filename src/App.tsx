import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppStore } from './store/useAppStore';
import { Sidebar } from './components/layout/Sidebar';
import { Topbar } from './components/layout/Topbar';
import { ImportPanel } from './components/import/ImportPanel';
import { SaveProjectModal } from './components/import/SaveProjectModal';
import { GraphView } from './components/graph/GraphView';
import { TablesView } from './components/views/TablesView';
import { RequestsView } from './components/views/RequestsView';
import { InsightsView } from './components/views/InsightsView';
import { HealthView } from './components/views/HealthView';
import { importAnalysis } from './core/persistence/jsonStore';
import { importProject } from './core/persistence/projectRepository';
import type { AnalysisResult } from './core/types';

export default function App() {
  const { state, actions } = useAppStore();
  const [dark, setDark] = useState(false);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  // Persist dark mode
  useEffect(() => {
    if (localStorage.getItem('lum_dark') === '1') setDark(true);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('lum_dark', dark ? '1' : '0');
  }, [dark]);

  // Import JSON (either project json or raw analysis json)
  const handleImportJSON = useCallback(() => jsonInputRef.current?.click(), []);

  const handleJSONFile = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const raw = await file.text();
      const parsed = JSON.parse(raw);
      // Detect if it's a project export (has .analysis key) or raw AnalysisResult
      if (parsed.analysis?.nodes) {
        // Import as new project entry
        const summary = await importProject(raw);
        actions.openProject(summary);
      } else {
        // Raw analysis JSON — just load into view without saving
        const result = parsed as AnalysisResult;
        actions.setAnalysis(result);
      }
    } catch {
      try {
        const result = await importAnalysis(file);
        actions.setAnalysis(result);
      } catch (err) {
        actions.setError(String(err));
      }
    }
    e.target.value = '';
  }, [actions]);

  const handleLoadDemo = useCallback((data: AnalysisResult) => {
    actions.setAnalysis(data);
  }, [actions]);

  const handleSelectNodeFromView = useCallback((id: string) => {
    actions.setSelectedNode(id);
    actions.setView('graph');
  }, [actions]);

  const handleNewScan = useCallback(() => {
    actions.reset();
  }, [actions]);

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground">
      {/* Hidden JSON input */}
      <input ref={jsonInputRef} type="file" accept=".json" className="sr-only" onChange={handleJSONFile} />

      {/* Sidebar */}
      <Sidebar
        view={state.view}
        onViewChange={actions.setView}
        analysis={state.analysis}
        projects={state.projects}
        currentProjectId={state.currentProjectId}
        onOpenProject={actions.openProject}
        onDeleteProject={actions.deleteProject}
        onRenameProject={actions.renameProject}
        onNewScan={handleNewScan}
      />

      {/* Main column */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <Topbar
          searchQuery={state.searchQuery}
          onSearch={actions.setSearchQuery}
          analysis={state.analysis}
          currentProjectName={state.currentProjectName}
          onImportJSON={handleImportJSON}
          dark={dark}
          onToggleDark={() => setDark(d => !d)}
        />

        {/* Views */}
        <main className="flex-1 min-h-0 overflow-auto">
          {state.view === 'import' && (
            <ImportPanel
              onScan={actions.scanFiles}
              onLoadDemo={handleLoadDemo}
              scanning={state.scanning}
              progress={state.scanProgress}
              options={state.scanOptions}
              onOptionsChange={actions.setScanOptions}
              error={state.error}
            />
          )}

          {state.view === 'graph' && state.analysis && (
            <div className="flex" style={{ height: 'calc(100vh - 49px)' }}>
              <GraphView
                analysis={state.analysis}
                selectedNodeId={state.selectedNodeId}
                onSelectNode={actions.setSelectedNode}
                searchQuery={state.searchQuery}
                typeFilter={state.nodeTypeFilter}
                onTypeFilterChange={actions.setNodeTypeFilter}
              />
            </div>
          )}

          {state.view === 'tables' && state.analysis && (
            <TablesView analysis={state.analysis} onSelectNode={handleSelectNodeFromView} />
          )}

          {state.view === 'requests' && state.analysis && (
            <RequestsView analysis={state.analysis} onSelectNode={handleSelectNodeFromView} />
          )}

          {state.view === 'insights' && state.analysis && (
            <InsightsView analysis={state.analysis} onSelectNode={handleSelectNodeFromView} />
          )}

          {state.view === 'health' && state.analysis && (
            <HealthView analysis={state.analysis} />
          )}
        </main>
      </div>

      {/* Save project modal (appears after every scan) */}
      {state.pendingSaveAnalysis && (
        <SaveProjectModal
          analysis={state.pendingSaveAnalysis}
          currentProjectName={state.currentProjectName}
          onSaveNew={name => actions.saveProject(name, state.pendingSaveAnalysis!)}
          onUpdate={() => actions.updateCurrentProject(state.pendingSaveAnalysis!)}
          onDismiss={actions.dismissPendingSave}
        />
      )}
    </div>
  );
}
