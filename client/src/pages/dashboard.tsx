import { useState } from "react";
import { usePersistentState } from "@/hooks/use-persistent-state";
import { useSession } from "@/contexts/SessionContext";
import { VulnerabilityScanner } from "@/components/VulnerabilityScanner";
import { SiteDiscovery } from "@/components/SiteDiscovery";
import { BrowserAutomation } from "@/components/BrowserAutomation";
import { ResultsDashboard } from "@/components/ResultsDashboard";
import { ExportModule } from "@/components/ExportModule";
import { MinimizedIcon } from "@/components/MinimizedIcon";

const tabs = [
  { id: 'scanner', label: 'Vulnerability Scanner', icon: 'fas fa-search' },
  { id: 'discovery', label: 'Site Discovery', icon: 'fas fa-sitemap' },
  { id: 'automation', label: 'Browser Automation', icon: 'fas fa-robot' },
  { id: 'results', label: 'Results Dashboard', icon: 'fas fa-bug' },
  { id: 'export', label: 'Export & Reports', icon: 'fas fa-download' }
];

export default function Dashboard() {
  const [state, setState] = usePersistentState('redteam_automation_ui_state', {
    isMinimized: false,
    activeTab: 'scanner'
  });

  const { currentSession } = useSession();
  const currentSite = {
    domain: currentSession?.domain || 'No active scan'
  };

  const toggleMinimized = () => {
    setState({ ...state, isMinimized: !state.isMinimized });
  };

  const switchTab = (tabId: string) => {
    setState({ ...state, activeTab: tabId });
  };

  const closePanel = () => {
    setState({ ...state, isMinimized: true });
  };

  if (state.isMinimized) {
    return <MinimizedIcon onExpand={toggleMinimized} />;
  }

  return (
    <div className="floating-panel">
      <div className="bg-card border border-border rounded-lg shadow-2xl w-[1200px] h-[800px] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border bg-muted/50">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-br from-primary to-secondary rounded-lg flex items-center justify-center">
              <i className="fas fa-shield-alt text-white text-sm"></i>
            </div>
            <div>
              <h1 className="text-lg font-bold">Red Team Automation Pro v5.0</h1>
              <p className="text-sm text-muted-foreground">Security Testing & Vulnerability Assessment Suite</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <div className="flex items-center space-x-2 text-sm text-muted-foreground">
              <i className="fas fa-globe"></i>
              <span>{currentSite.domain}</span>
            </div>
            <button 
              className="p-2 hover:bg-muted rounded-md transition-colors" 
              onClick={toggleMinimized}
              data-testid="button-minimize"
            >
              <i className="fas fa-minus text-sm"></i>
            </button>
            <button 
              className="p-2 hover:bg-muted rounded-md transition-colors" 
              onClick={closePanel}
              data-testid="button-close"
            >
              <i className="fas fa-times text-sm"></i>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-border bg-muted/20">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              className={`px-4 py-3 text-sm font-medium transition-colors ${
                state.activeTab === tab.id
                  ? 'tab-active'
                  : 'hover:bg-muted'
              }`}
              onClick={() => switchTab(tab.id)}
              data-testid={`tab-${tab.id}`}
            >
              <i className={`${tab.icon} mr-2`}></i>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-hidden">
          {state.activeTab === 'scanner' && <VulnerabilityScanner />}
          {state.activeTab === 'discovery' && <SiteDiscovery />}
          {state.activeTab === 'automation' && <BrowserAutomation />}
          {state.activeTab === 'results' && <ResultsDashboard />}
          {state.activeTab === 'export' && <ExportModule />}
        </div>
      </div>
    </div>
  );
}
