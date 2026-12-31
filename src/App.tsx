/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { DEFAULT_CONFIG, PopkyConfig } from './data/popkyData';
import { downloadRepoZip } from './utils/repoGenerator';
import { ActiveView, TopBar } from './components/TopBar';
import { OverviewSection } from './components/OverviewSection';
import { LiveDesktopSection } from './components/LiveDesktopSection';
import { TweaksSection } from './components/TweaksSection';
import { InstallerSection } from './components/InstallerSection';
import { GitHubStudioSection } from './components/GitHubStudioSection';

const CONFIG_STORAGE_KEY = 'popkyos_config_v1';
const APPS_STORAGE_KEY = 'popkyos_installed_apps_v1';

function loadConfig(): PopkyConfig {
  try {
    const raw = window.localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<PopkyConfig>;
    return {
      ...DEFAULT_CONFIG,
      ...parsed,
      enabledTweaks: {
        ...DEFAULT_CONFIG.enabledTweaks,
        ...(parsed.enabledTweaks || {}),
      },
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

function loadInstalledApps(): string[] {
  try {
    const raw = window.localStorage.getItem(APPS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('overview');
  const [config, setConfig] = useState<PopkyConfig>(loadConfig);
  const [installedApps, setInstalledApps] = useState<string[]>(loadInstalledApps);
  const [exportingZip, setExportingZip] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors
    }
  }, [config]);

  useEffect(() => {
    try {
      window.localStorage.setItem(APPS_STORAGE_KEY, JSON.stringify(installedApps));
    } catch {
      // Ignore storage quota errors
    }
  }, [installedApps]);

  const handleUpdateConfig = (patch: Partial<PopkyConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleToggleTweak = (tweakId: string) => {
    setConfig((prev) => ({
      ...prev,
      enabledTweaks: {
        ...prev.enabledTweaks,
        [tweakId]: !prev.enabledTweaks[tweakId],
      },
    }));
  };

  const handleToggleInstalledApp = (appId: string) => {
    setInstalledApps((prev) =>
      prev.includes(appId) ? prev.filter((id) => id !== appId) : [...prev, appId]
    );
  };

  const handleDownloadZip = async () => {
    if (exportingZip) return;
    setExportingZip(true);
    try {
      await downloadRepoZip(config);
      setExportNotice(`Downloaded popkyos-${config.gpuProfile}-${config.kernelArch}-repo.zip`);
      window.setTimeout(() => setExportNotice(null), 4000);
    } finally {
      setExportingZip(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090A0C] text-[#F1F2F4] flex flex-col">
      <TopBar
        activeView={activeView}
        onNavigate={setActiveView}
        onExportClick={() => {
          setActiveView('github');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <main className="flex-1">
        {activeView === 'overview' && (
          <OverviewSection
            config={config}
            onNavigate={setActiveView}
            onDownloadZip={handleDownloadZip}
          />
        )}

        {activeView === 'desktop' && (
          <LiveDesktopSection
            config={config}
            onUpdateConfig={handleUpdateConfig}
            installedApps={installedApps}
            onToggleInstalledApp={handleToggleInstalledApp}
            onNavigate={setActiveView}
          />
        )}

        {activeView === 'tweaks' && (
          <TweaksSection
            config={config}
            onUpdateConfig={handleUpdateConfig}
            onToggleTweak={handleToggleTweak}
            onNavigate={setActiveView}
          />
        )}

        {activeView === 'installer' && (
          <InstallerSection
            config={config}
            onUpdateConfig={handleUpdateConfig}
            onNavigate={setActiveView}
          />
        )}

        {activeView === 'github' && (
          <GitHubStudioSection
            config={config}
            onDownloadZip={handleDownloadZip}
            exportingZip={exportingZip}
          />
        )}
      </main>

      {exportNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-lg bg-[#161920] border border-[#FF5A1F]/60 text-xs font-mono text-white shadow-xl"
        >
          {exportNotice}
        </div>
      )}
    </div>
  );
}
