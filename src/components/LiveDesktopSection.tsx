import React, { useEffect, useRef, useState } from 'react';
import {
  Gamepad2,
  Globe,
  ShoppingBag,
  Terminal,
  Cpu,
  Minus,
  Square,
  X,
  Search,
  Play,
  Square as StopIcon,
  Check,
  Download,
  Trash2,
  ShieldCheck,
  RotateCcw,
} from 'lucide-react';
import {
  ASSETS,
  AppSource,
  GpuProfile,
  PopkyConfig,
  STEAM_LIBRARY,
  STORE_APPS,
  computeBootMetrics,
  countEnabledTweaks,
} from '../data/popkyData';
import type { ActiveView } from './TopBar';

type WindowId = 'steam' | 'chromium' | 'store' | 'terminal' | 'settings';

interface WindowState {
  id: WindowId;
  title: string;
  open: boolean;
  minimized: boolean;
  maximized: boolean;
  zIndex: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

interface LiveDesktopSectionProps {
  config: PopkyConfig;
  onUpdateConfig: (patch: Partial<PopkyConfig>) => void;
  installedApps: string[];
  onToggleInstalledApp: (appId: string) => void;
  onNavigate: (view: ActiveView) => void;
}

const INITIAL_WINDOWS: Record<WindowId, WindowState> = {
  steam: {
    id: 'steam',
    title: 'Steam — Pre-configured',
    open: true,
    minimized: false,
    maximized: false,
    zIndex: 20,
    x: 36,
    y: 28,
    w: 690,
    h: 430,
  },
  store: {
    id: 'store',
    title: 'Popky Store — AUR / Flatpak / AppImage',
    open: false,
    minimized: false,
    maximized: false,
    zIndex: 18,
    x: 110,
    y: 44,
    w: 760,
    h: 470,
  },
  chromium: {
    id: 'chromium',
    title: 'Ungoogled Chromium',
    open: false,
    minimized: false,
    maximized: false,
    zIndex: 17,
    x: 90,
    y: 52,
    w: 700,
    h: 430,
  },
  terminal: {
    id: 'terminal',
    title: 'popky-sh — Terminal',
    open: true,
    minimized: false,
    maximized: false,
    zIndex: 21,
    x: 380,
    y: 170,
    w: 560,
    h: 350,
  },
  settings: {
    id: 'settings',
    title: 'Game Mode & Graphics Stack',
    open: false,
    minimized: false,
    maximized: false,
    zIndex: 19,
    x: 140,
    y: 56,
    w: 660,
    h: 440,
  },
};

export const LiveDesktopSection: React.FC<LiveDesktopSectionProps> = ({
  config,
  onUpdateConfig,
  installedApps,
  onToggleInstalledApp,
  onNavigate,
}) => {
  const [windows, setWindows] = useState<Record<WindowId, WindowState>>(INITIAL_WINDOWS);
  const [topZ, setTopZ] = useState(25);
  const [workspace, setWorkspace] = useState<1 | 2 | 3>(1);
  const [runningGameId, setRunningGameId] = useState<string | null>(null);
  const [gameModeActive, setGameModeActive] = useState(false);
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  );
  const [storeFilter, setStoreFilter] = useState<'All' | AppSource>('All');
  const [storeQuery, setStoreQuery] = useState('');
  const [installingId, setInstallingId] = useState<string | null>(null);
  const [wallpaperFailed, setWallpaperFailed] = useState(false);
  const [browserUrl, setBrowserUrl] = useState('popky://start');

  // Terminal state
  const boot = computeBootMetrics(config);
  const [termInput, setTermInput] = useState('');
  const [termLines, setTermLines] = useState<string[]>([
    `PopkyOS (linux-popky ${config.scheduler} · ${config.tickRate})`,
    'Type "help" to inspect kernel, boot time, store, or backup status.',
  ]);
  const termEndRef = useRef<HTMLDivElement>(null);

  // Dragging state
  const dragRef = useRef<{
    id: WindowId;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setClock(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }, 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    termEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [termLines]);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!dragRef.current) return;
      const { id, startX, startY, originX, originY } = dragRef.current;
      const nextX = Math.max(8, originX + (e.clientX - startX));
      const nextY = Math.max(8, originY + (e.clientY - startY));
      setWindows((prev) => ({
        ...prev,
        [id]: { ...prev[id], x: nextX, y: nextY },
      }));
    };
    const handlePointerUp = () => {
      dragRef.current = null;
    };
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  const focusWindow = (id: WindowId) => {
    setTopZ((z) => {
      const next = z + 1;
      setWindows((prev) => ({
        ...prev,
        [id]: { ...prev[id], open: true, minimized: false, zIndex: next },
      }));
      return next;
    });
  };

  const toggleDockApp = (id: WindowId) => {
    const win = windows[id];
    if (!win.open || win.minimized) {
      focusWindow(id);
      return;
    }
    if (win.zIndex === topZ) {
      setWindows((prev) => ({ ...prev, [id]: { ...prev[id], minimized: true } }));
    } else {
      focusWindow(id);
    }
  };

  const closeWindow = (id: WindowId) => {
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], open: false } }));
  };

  const minimizeWindow = (id: WindowId) => {
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], minimized: true } }));
  };

  const toggleMaximize = (id: WindowId) => {
    setWindows((prev) => ({
      ...prev,
      [id]: { ...prev[id], maximized: !prev[id].maximized, zIndex: topZ + 1 },
    }));
    setTopZ((z) => z + 1);
  };

  const handleLaunchGame = (gameId: string) => {
    if (runningGameId === gameId) {
      setRunningGameId(null);
      setGameModeActive(false);
      return;
    }
    setRunningGameId(gameId);
    if (config.autoGameMode) {
      setGameModeActive(true);
    }
  };

  const handleInstallAction = (appId: string) => {
    if (installingId) return;
    if (installedApps.includes(appId)) {
      onToggleInstalledApp(appId);
      return;
    }
    setInstallingId(appId);
    window.setTimeout(() => {
      onToggleInstalledApp(appId);
      setInstallingId(null);
    }, 650);
  };

  const runTerminalCommand = (raw: string) => {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;
    const output: string[] = [`${config.username}@${config.hostname}:~$ ${raw}`];

    if (cmd === 'help') {
      output.push(
        'Available commands: fastfetch, uname -a, systemd-analyze, gamemode, store, sysctl, backup-status, clear'
      );
    } else if (cmd === 'clear') {
      setTermLines([]);
      setTermInput('');
      return;
    } else if (cmd === 'uname -a') {
      output.push(
        `Linux ${config.hostname} 6.13.4-popky-${config.scheduler.toLowerCase()} #1 SMP PREEMPT_FULL ${config.kernelArch} GNU/Linux`
      );
    } else if (cmd === 'fastfetch' || cmd === 'neofetch') {
      output.push(
        `OS: PopkyOS (${config.kernelArch})`,
        `Kernel: linux-popky (${config.scheduler}, ${config.tickRate})`,
        `Shell: Popky Shell (Wayland Direct Scanout)`,
        `GPU Stack: ${config.gpuProfile.toUpperCase()} (NVIDIA + AMD pre-installed)`,
        `Preinstalled Apps: Steam, Ungoogled Chromium`,
        `Game Mode: ${gameModeActive ? 'ACTIVE (governor=performance, quantum=128)' : 'Ready'}`,
        `Tweaks Enabled: ${countEnabledTweaks(config)} active`
      );
    } else if (cmd === 'systemd-analyze') {
      output.push(
        `Startup finished in ${boot.firmware.toFixed(1)}s (firmware) + ${boot.loader.toFixed(1)}s (loader) + ${boot.kernel.toFixed(1)}s (kernel) + ${boot.userspace.toFixed(1)}s (userspace) = ${boot.total.toFixed(1)}s`
      );
    } else if (cmd === 'gamemode') {
      output.push(
        `auto_gamemode=${config.autoGameMode ? 'on' : 'manual'}`,
        `active=${gameModeActive ? 'true' : 'false'}`,
        `cpu_governor=${gameModeActive ? 'performance' : 'schedutil'}`,
        `pipewire_quantum=${config.enabledTweaks.pipewire_quantum ? '128 (2.6ms)' : '1024 (21.3ms)'}`,
        `direct_scanout=${config.enabledTweaks.direct_scanout ? 'enabled' : 'disabled'}`
      );
    } else if (cmd === 'store') {
      output.push(
        `Popky Store backends: AUR (yay), Flatpak (flathub), AppImage`,
        `Installed user packages: ${installedApps.length} (${installedApps.join(', ') || 'base only'})`
      );
    } else if (cmd === 'sysctl') {
      output.push(
        `vm.max_map_count = ${config.enabledTweaks.max_map_count ? '2147483642' : '65530'}`,
        `vm.swappiness = ${config.enabledTweaks.swappiness_zram ? '10' : '60'}`,
        `net.ipv4.tcp_congestion_control = ${config.enabledTweaks.tcp_bbr ? 'bbr' : 'cubic'}`
      );
    } else if (cmd === 'backup-status') {
      output.push(
        'Backup service: NOT INSTALLED',
        'Tracked as open GitHub milestone: .github/ISSUE_TEMPLATE/automated-backup-system.md'
      );
    } else {
      output.push(`popky-sh: command not found: ${cmd} (try "help")`);
    }

    setTermLines((prev) => [...prev, ...output]);
    setTermInput('');
  };

  const filteredApps = STORE_APPS.filter((app) => {
    const matchesSource = storeFilter === 'All' || app.source === storeFilter;
    const q = storeQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      app.name.toLowerCase().includes(q) ||
      app.packageId.toLowerCase().includes(q) ||
      app.summary.toLowerCase().includes(q);
    return matchesSource && matchesQuery;
  });

  const runningGame = STEAM_LIBRARY.find((g) => g.id === runningGameId);

  const renderWindowFrame = (id: WindowId, content: React.ReactNode) => {
    const win = windows[id];
    if (!win.open || win.minimized) return null;
    const isFocused = win.zIndex === topZ;

    const frameStyle: React.CSSProperties = win.maximized
      ? { top: 8, left: 8, right: 8, bottom: 8, zIndex: win.zIndex }
      : {
          top: win.y,
          left: win.x,
          width: `min(${win.w}px, calc(100% - 16px))`,
          height: `min(${win.h}px, calc(100% - 16px))`,
          zIndex: win.zIndex,
        };

    return (
      <div
        key={id}
        onMouseDown={() => focusWindow(id)}
        style={frameStyle}
        className={`absolute flex flex-col rounded-xl overflow-hidden bg-[#101216]/95 backdrop-blur-xl border shadow-2xl transition-colors ${
          isFocused ? 'border-white/[0.18]' : 'border-white/[0.08]'
        }`}
      >
        <div
          onPointerDown={(e) => {
            if (win.maximized) return;
            dragRef.current = {
              id,
              startX: e.clientX,
              startY: e.clientY,
              originX: win.x,
              originY: win.y,
            };
          }}
          className="h-10 shrink-0 px-3.5 bg-[#15181E] border-b border-white/[0.07] flex items-center justify-between cursor-grab active:cursor-grabbing select-none"
        >
          <span className="text-xs font-medium text-zinc-200 truncate pr-4">{win.title}</span>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                minimizeWindow(id);
              }}
              aria-label={`Minimize ${win.title}`}
              className="w-7 h-7 flex items-center justify-center rounded text-zinc-400 hover:text-white hover:bg-white/[0.08] cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleMaximize(id);
              }}
              aria-label={`Maximize ${win.title}`}
              className="w-7 h-7 flex items-center justify-center rounded text-zinc-400 hover:text-white hover:bg-white/[0.08] cursor-pointer"
            >
              <Square className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                closeWindow(id);
              }}
              aria-label={`Close ${win.title}`}
              className="w-7 h-7 flex items-center justify-center rounded text-zinc-400 hover:text-white hover:bg-[#FF5A1F] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-auto min-h-0">{content}</div>
      </div>
    );
  };

  const dockItems: { id: WindowId; label: string; icon: React.ReactNode }[] = [
    { id: 'steam', label: 'Steam', icon: <Gamepad2 className="w-5 h-5" /> },
    { id: 'chromium', label: 'Chromium', icon: <Globe className="w-5 h-5" /> },
    { id: 'store', label: 'Popky Store', icon: <ShoppingBag className="w-5 h-5" /> },
    { id: 'settings', label: 'Game Mode', icon: <Cpu className="w-5 h-5" /> },
    { id: 'terminal', label: 'Terminal', icon: <Terminal className="w-5 h-5" /> },
  ];

  return (
    <section className="max-w-[1360px] mx-auto px-5 md:px-8 py-8 md:py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-zinc-400 mb-1">Interactive Preview</p>
          <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-white">
            Popky Shell Desktop
          </h1>
          <p className="text-sm text-zinc-400 mt-1.5">
            Drag windows, launch a Steam game to trigger Automatic Game Mode, install AUR/Flatpak/AppImage apps, or run terminal commands.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setWindows(INITIAL_WINDOWS)}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-zinc-300 hover:text-white border border-white/[0.12] rounded-md whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Window Layout
        </button>
      </div>

      {/* Simulated Wayland Desktop Frame */}
      <div className="rounded-xl overflow-hidden border border-white/[0.12] bg-[#090A0C] flex flex-col h-[680px]">
        {/* Popky Shell Top Bar */}
        <div className="h-10 shrink-0 px-4 bg-[#0B0D11]/95 border-b border-white/[0.08] flex items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-display font-semibold text-white mr-2">Popky</span>
            {([1, 2, 3] as const).map((ws) => (
              <button
                key={ws}
                type="button"
                onClick={() => setWorkspace(ws)}
                className={`w-6 h-6 rounded text-xs font-mono tabular-nums cursor-pointer transition-colors ${
                  workspace === ws
                    ? 'bg-white text-[#090A0C] font-semibold'
                    : 'text-zinc-400 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                {ws}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setGameModeActive((prev) => !prev)}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                gameModeActive
                  ? 'bg-[#FF5A1F] text-white'
                  : 'text-zinc-300 hover:text-white bg-white/[0.06]'
              }`}
            >
              {gameModeActive ? 'Game Mode: Active' : 'Game Mode: Standby'}
            </button>
            <span className="hidden sm:inline font-mono text-zinc-400 tabular-nums">
              {config.gpuProfile.toUpperCase()}
            </span>
            <span className="font-mono text-zinc-200 tabular-nums">{clock}</span>
          </div>
        </div>

        {/* Desktop Canvas */}
        <div className="relative flex-1 overflow-hidden">
          {!wallpaperFailed ? (
            <img
              src={ASSETS.desktopWallpaper}
              alt="PopkyOS obsidian minimalist desktop wallpaper"
              referrerPolicy="no-referrer"
              onError={() => setWallpaperFailed(true)}
              className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#14171D] via-[#0B0C0F] to-[#090A0C]" />
          )}

          {/* Active Game Mode Banner Overlay inside Desktop */}
          {runningGame && gameModeActive && (
            <div className="absolute top-3 right-3 z-40 px-4 py-2.5 rounded-lg bg-[#0D0F14]/95 border border-[#FF5A1F]/50 backdrop-blur-md text-xs text-white flex items-center gap-4">
              <div>
                <p className="font-semibold text-[#FF5A1F]">Game Mode engaged · {runningGame.title}</p>
                <p className="text-zinc-400 font-mono tabular-nums mt-0.5">
                  CPU: performance · Audio: 2.6 ms · {runningGame.targetFps} FPS cap
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRunningGameId(null);
                  setGameModeActive(false);
                }}
                className="px-2.5 py-1 rounded bg-white/[0.08] hover:bg-white/[0.15] text-white cursor-pointer"
              >
                Stop
              </button>
            </div>
          )}

          {/* Desktop Windows */}
          {renderWindowFrame(
            'steam',
            <div className="p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
                <div>
                  <h2 className="font-display text-lg font-semibold text-white">Steam Library</h2>
                  <p className="text-xs text-zinc-400">
                    Proton-GE 9-22 · NTSync · Gamescope · Pre-configured out of the box
                  </p>
                </div>
                <span className="text-xs font-mono text-zinc-300 tabular-nums">
                  {config.autoGameMode ? 'Auto Game Mode on' : 'Manual Game Mode'}
                </span>
              </div>

              <div className="divide-y divide-white/[0.06]">
                {STEAM_LIBRARY.map((game) => {
                  const isRunning = runningGameId === game.id;
                  return (
                    <div
                      key={game.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-white">{game.title}</p>
                          {isRunning && (
                            <span className="text-xs font-medium text-[#FF5A1F]">Running</span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-400 mt-0.5">
                          {game.runtime} · {game.diskSize} · {game.latencyMs} avg latency
                        </p>
                        <p className="text-[11px] font-mono text-zinc-500 mt-1 truncate">
                          {game.launchArgs}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleLaunchGame(game.id)}
                        className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          isRunning
                            ? 'bg-white/[0.1] text-white hover:bg-white/[0.18]'
                            : 'bg-[#FF5A1F] text-white hover:bg-[#FF6E3A]'
                        }`}
                      >
                        {isRunning ? (
                          <>
                            <StopIcon className="w-3.5 h-3.5" />
                            Stop
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5" />
                            Play
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {renderWindowFrame(
            'store',
            <div className="p-5 flex flex-col h-full gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1 p-1 bg-white/[0.05] rounded-lg self-start">
                  {(['All', 'AUR', 'Flatpak', 'AppImage'] as const).map((src) => (
                    <button
                      key={src}
                      type="button"
                      onClick={() => setStoreFilter(src)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        storeFilter === src
                          ? 'bg-white text-[#090A0C]'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {src}
                    </button>
                  ))}
                </div>
                <div className="relative flex-1 sm:max-w-[240px]">
                  <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={storeQuery}
                    onChange={(e) => setStoreQuery(e.target.value)}
                    placeholder="Search packages..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-white/[0.05] border border-white/[0.1] rounded-md text-white placeholder:text-zinc-500"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-auto divide-y divide-white/[0.06]">
                {filteredApps.length === 0 ? (
                  <p className="py-10 text-center text-sm text-zinc-400">
                    No packages match “{storeQuery}”.
                  </p>
                ) : (
                  filteredApps.map((app) => {
                    const isInstalled = app.preinstalled || installedApps.includes(app.id);
                    const isWorking = installingId === app.id;
                    return (
                      <div
                        key={app.id}
                        className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="text-sm font-semibold text-white">{app.name}</span>
                            <span className="text-xs text-zinc-400">
                              {app.source} · {app.version} · {app.size}
                            </span>
                          </div>
                          <p className="text-xs text-zinc-400 mt-1">{app.summary}</p>
                          <p className="text-[11px] font-mono text-zinc-500 mt-1">
                            {app.installCmd}
                          </p>
                        </div>

                        {app.preinstalled ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400 whitespace-nowrap shrink-0">
                            <Check className="w-3.5 h-3.5 text-[#FF5A1F]" />
                            Preinstalled
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={isWorking}
                            onClick={() => handleInstallAction(app.id)}
                            className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                              isInstalled
                                ? 'border border-white/[0.12] text-zinc-300 hover:text-white hover:border-white/[0.25]'
                                : 'bg-[#FF5A1F] text-white hover:bg-[#FF6E3A]'
                            }`}
                          >
                            {isWorking ? (
                              'Installing...'
                            ) : isInstalled ? (
                              <>
                                <Trash2 className="w-3.5 h-3.5" />
                                Remove
                              </>
                            ) : (
                              <>
                                <Download className="w-3.5 h-3.5" />
                                Install
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {renderWindowFrame(
            'chromium',
            <div className="flex flex-col h-full">
              <div className="p-2.5 bg-[#13161B] border-b border-white/[0.07] flex items-center gap-2">
                <input
                  type="text"
                  value={browserUrl}
                  onChange={(e) => setBrowserUrl(e.target.value)}
                  className="flex-1 px-3 py-1.5 text-xs font-mono bg-[#0B0D11] border border-white/[0.08] rounded text-zinc-200"
                />
                <ShieldCheck className="w-4 h-4 text-[#FF5A1F] shrink-0 mr-1" />
              </div>
              <div className="flex-1 p-8 flex flex-col justify-center max-w-lg mx-auto text-center space-y-4">
                <h2 className="font-display text-2xl font-bold text-white">Ungoogled Chromium</h2>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  The only third-party application preinstalled on PopkyOS alongside Steam.
                  Telemetry, background updaters, and remote Google endpoints are stripped at
                  compile time.
                </p>
                <div className="pt-2 flex flex-wrap justify-center gap-4 text-xs font-mono text-zinc-400">
                  <span>Hardware VAAPI/NVDEC</span>
                  <span aria-hidden="true">·</span>
                  <span>Wayland Native</span>
                  <span aria-hidden="true">·</span>
                  <span>Zero Telemetry</span>
                </div>
              </div>
            </div>
          )}

          {renderWindowFrame(
            'settings',
            <div className="p-5 space-y-6">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  Automatic Game Mode
                </h2>
                <p className="text-xs text-zinc-400 mt-1">
                  Automatically adjusts CPU governor, GPU clocks, audio quantum, and display scanout
                  whenever a game launches.
                </p>
                <div className="mt-3 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onUpdateConfig({ autoGameMode: !config.autoGameMode })}
                    className={`px-4 py-2 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                      config.autoGameMode
                        ? 'bg-[#FF5A1F] text-white'
                        : 'bg-white/[0.08] text-zinc-300'
                    }`}
                  >
                    {config.autoGameMode ? 'Enabled Automatically' : 'Manual Toggle Only'}
                  </button>
                </div>
              </div>

              <div className="pt-5 border-t border-white/[0.08]">
                <h3 className="text-sm font-semibold text-white mb-2">Active GPU Driver Stack</h3>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'dual', label: 'Dual (NVIDIA + AMD)' },
                      { id: 'nvidia', label: 'NVIDIA Open DKMS' },
                      { id: 'amd', label: 'AMD Mesa RADV / ACO' },
                    ] as { id: GpuProfile; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateConfig({ gpuProfile: opt.id })}
                      className={`px-3.5 py-2 text-xs font-medium rounded-md border cursor-pointer transition-colors ${
                        config.gpuProfile === opt.id
                          ? 'bg-white text-[#090A0C] border-white'
                          : 'text-zinc-300 border-white/[0.12] hover:border-white/[0.25]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-5 border-t border-white/[0.08] space-y-2">
                <h3 className="text-sm font-semibold text-white">Automated Backup System</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Not yet implemented in PopkyOS v1.0. Tracked as the single remaining milestone in
                  your exported GitHub repository issue template.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('github')}
                  className="text-xs font-medium text-[#FF5A1F] hover:text-[#FF6E3A] cursor-pointer"
                >
                  View GitHub Issue Template
                </button>
              </div>
            </div>
          )}

          {renderWindowFrame(
            'terminal',
            <div className="h-full bg-[#090B0E] p-4 font-mono text-xs text-zinc-200 flex flex-col">
              <div className="flex-1 overflow-auto space-y-1.5 leading-relaxed">
                {termLines.map((line, i) => (
                  <p key={i} className="whitespace-pre-wrap break-words text-zinc-300">
                    {line}
                  </p>
                ))}
                <div ref={termEndRef} />
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runTerminalCommand(termInput);
                }}
                className="mt-3 pt-2 border-t border-white/[0.08] flex items-center gap-2"
              >
                <span className="text-[#FF5A1F] shrink-0">
                  {config.username}@{config.hostname}:$
                </span>
                <input
                  type="text"
                  value={termInput}
                  onChange={(e) => setTermInput(e.target.value)}
                  placeholder="fastfetch"
                  className="flex-1 bg-transparent text-white placeholder:text-zinc-600 focus:outline-none"
                />
              </form>
            </div>
          )}
        </div>

        {/* Popky Shell Dock */}
        <div className="h-16 shrink-0 bg-[#0B0D11]/95 border-t border-white/[0.08] px-4 flex items-center justify-center gap-2">
          {dockItems.map((item) => {
            const win = windows[item.id];
            const isOpen = win.open;
            const isActive = win.open && !win.minimized && win.zIndex === topZ;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleDockApp(item.id)}
                title={item.label}
                aria-label={item.label}
                className={`relative flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-white/[0.12] text-white'
                    : isOpen
                    ? 'bg-white/[0.05] text-zinc-200 hover:bg-white/[0.1]'
                    : 'text-zinc-400 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                {item.icon}
                <span className="hidden sm:inline">{item.label}</span>
                {isOpen && (
                  <span
                    className={`absolute bottom-1 left-1/2 -translate-x-1/2 w-4 h-[2px] rounded-full ${
                      isActive ? 'bg-[#FF5A1F]' : 'bg-zinc-500'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
