import React, { useState } from 'react';
import { Copy, Check, Download, RotateCcw, ArrowRight } from 'lucide-react';
import {
  DEFAULT_CONFIG,
  PopkyConfig,
  TWEAKS,
  TWEAK_CATEGORIES,
  TweakItem,
  computeBootMetrics,
  countEnabledTweaks,
} from '../data/popkyData';
import {
  buildGamemodeIni,
  buildKernelCmdline,
  buildSysctlConf,
  downloadTextFile,
} from '../utils/repoGenerator';
import type { ActiveView } from './TopBar';

interface TweaksSectionProps {
  config: PopkyConfig;
  onUpdateConfig: (patch: Partial<PopkyConfig>) => void;
  onToggleTweak: (id: string) => void;
  onNavigate: (view: ActiveView) => void;
}

export const TweaksSection: React.FC<TweaksSectionProps> = ({
  config,
  onUpdateConfig,
  onToggleTweak,
  onNavigate,
}) => {
  const [activeCategory, setActiveCategory] = useState<'all' | TweakItem['category']>('all');
  const [previewTab, setPreviewTab] = useState<'cmdline' | 'sysctl' | 'gamemode'>('sysctl');
  const [copied, setCopied] = useState(false);

  const boot = computeBootMetrics(config);
  const enabledCount = countEnabledTweaks(config);

  const visibleTweaks = TWEAKS.filter((t) => {
    const matchCat = activeCategory === 'all' || t.category === activeCategory;
    return matchCat;
  });

  const previewContent =
    previewTab === 'cmdline'
      ? buildKernelCmdline(config)
      : previewTab === 'sysctl'
      ? buildSysctlConf(config)
      : buildGamemodeIni(config);

  const previewFilename =
    previewTab === 'cmdline'
      ? 'popky-kernel-cmdline.txt'
      : previewTab === 'sysctl'
      ? '99-popky-gaming.conf'
      : 'gamemode.ini';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(previewContent);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in restricted iframe contexts
    }
  };

  const resetDefaults = () => {
    onUpdateConfig({
      kernelArch: DEFAULT_CONFIG.kernelArch,
      tickRate: DEFAULT_CONFIG.tickRate,
      scheduler: DEFAULT_CONFIG.scheduler,
      enabledTweaks: { ...DEFAULT_CONFIG.enabledTweaks },
      autoGameMode: DEFAULT_CONFIG.autoGameMode,
    });
  };

  return (
    <section className="max-w-[1360px] mx-auto px-5 md:px-8 py-8 md:py-12 space-y-10">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-zinc-400 mb-1.5">Performance Tuning</p>
          <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-white">
            Kernel and latency tweak matrix
          </h1>
          <p className="text-sm md:text-base text-zinc-400 mt-2">
            Every toggle directly updates your generated kernel cmdline, sysctl rules, Game Mode
            profile, and downloadable GitHub ISO build.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={resetDefaults}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-zinc-300 hover:text-white border border-white/[0.12] rounded-md cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Defaults
          </button>
          <button
            type="button"
            onClick={() => onNavigate('github')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#FF5A1F] hover:bg-[#FF6E3A] rounded-md cursor-pointer whitespace-nowrap shrink-0"
          >
            Open GitHub Build
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Kernel Build Selectors + Live Boot Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-white/[0.08] bg-[#111317] p-6 grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div>
            <p className="text-xs font-medium text-zinc-400 mb-2">CPU Scheduler</p>
            <div className="flex flex-col gap-1.5">
              {(['BORE', 'sched_ext (scx_lavd)', 'EEVDF'] as const).map((sch) => (
                <button
                  key={sch}
                  type="button"
                  onClick={() => onUpdateConfig({ scheduler: sch })}
                  className={`text-left px-3 py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                    config.scheduler === sch
                      ? 'bg-white text-[#090A0C] border-white'
                      : 'text-zinc-300 border-white/[0.08] hover:border-white/[0.2]'
                  }`}
                >
                  {sch}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-zinc-400 mb-2">Timer Tickrate</p>
            <div className="flex flex-col gap-1.5">
              {(['1000Hz', '500Hz', '250Hz'] as const).map((hz) => (
                <button
                  key={hz}
                  type="button"
                  onClick={() => onUpdateConfig({ tickRate: hz })}
                  className={`text-left px-3 py-2 text-xs font-mono font-medium rounded-md border transition-colors cursor-pointer tabular-nums ${
                    config.tickRate === hz
                      ? 'bg-white text-[#090A0C] border-white'
                      : 'text-zinc-300 border-white/[0.08] hover:border-white/[0.2]'
                  }`}
                >
                  {hz}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-zinc-400 mb-2">Compiler Target</p>
            <div className="flex flex-col gap-1.5">
              {(['x86-64-v3', 'x86-64-v4', 'native'] as const).map((arch) => (
                <button
                  key={arch}
                  type="button"
                  onClick={() => onUpdateConfig({ kernelArch: arch })}
                  className={`text-left px-3 py-2 text-xs font-mono font-medium rounded-md border transition-colors cursor-pointer ${
                    config.kernelArch === arch
                      ? 'bg-white text-[#090A0C] border-white'
                      : 'text-zinc-300 border-white/[0.08] hover:border-white/[0.2]'
                  }`}
                >
                  {arch}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Dynamic Cold Boot Breakdown */}
        <div className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#111317] p-6 flex flex-col justify-between gap-5">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-zinc-400">Estimated Cold Boot</p>
              <p className="font-mono text-3xl font-bold text-white tabular-nums mt-1">
                {boot.total.toFixed(1)}s
              </p>
            </div>
            <p className="text-xs font-mono text-zinc-400 tabular-nums">
              {enabledCount} / {TWEAKS.length} tweaks on
            </p>
          </div>

          <div className="space-y-2.5">
            {[
              { label: 'UEFI Firmware', val: boot.firmware, color: 'bg-zinc-600' },
              { label: 'systemd-boot', val: boot.loader, color: 'bg-zinc-400' },
              { label: 'linux-popky kernel', val: boot.kernel, color: 'bg-[#FF5A1F]' },
              { label: 'Wayland userspace', val: boot.userspace, color: 'bg-zinc-200' },
            ].map((stage) => {
              const pct = Math.max(4, Math.min(100, (stage.val / Math.max(boot.total, 1)) * 100));
              return (
                <div key={stage.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-400">{stage.label}</span>
                    <span className="font-mono text-zinc-200 tabular-nums">
                      {stage.val.toFixed(1)}s
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${stage.color} transition-all duration-200`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Category Filter + Tweak List + Live Generated Config */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        <div className="xl:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#111317] border border-white/[0.08] rounded-lg">
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeCategory === 'all'
                  ? 'bg-white text-[#090A0C]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              All Tweaks
            </button>
            {TWEAK_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  activeCategory === cat.id
                    ? 'bg-white text-[#090A0C]'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#111317] divide-y divide-white/[0.06]">
            {visibleTweaks.map((tweak) => {
              const enabled = Boolean(config.enabledTweaks[tweak.id]);
              return (
                <div
                  key={tweak.id}
                  className="p-5 flex items-start justify-between gap-5 hover:bg-white/[0.02] transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                      <h3 className="text-sm font-semibold text-white">{tweak.name}</h3>
                      <span className="text-xs text-zinc-400">
                        {tweak.impact}
                        {tweak.risk === 'advanced' ? ' · Advanced tradeoff' : ''}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-zinc-400">{tweak.summary}</p>
                    <p className="text-[11px] font-mono text-zinc-500 break-all pt-0.5">
                      {tweak.configKey}={tweak.configValue}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-label={`Toggle ${tweak.name}`}
                    onClick={() => onToggleTweak(tweak.id)}
                    className={`relative shrink-0 w-11 h-6 rounded-full transition-colors cursor-pointer mt-0.5 ${
                      enabled ? 'bg-[#FF5A1F]' : 'bg-white/[0.14]'
                    }`}
                  >
                    <span
                      className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform duration-150 ${
                        enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Config Output Panel */}
        <div className="xl:col-span-5 xl:sticky xl:top-24 rounded-xl border border-white/[0.08] bg-[#111317] overflow-hidden">
          <div className="p-4 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-white/[0.05] rounded-lg">
              {(
                [
                  { id: 'sysctl', label: 'sysctl' },
                  { id: 'cmdline', label: 'cmdline' },
                  { id: 'gamemode', label: 'gamemode.ini' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPreviewTab(tab.id)}
                  className={`px-3 py-1 text-xs font-mono font-medium rounded-md cursor-pointer transition-colors ${
                    previewTab === tab.id
                      ? 'bg-white text-[#090A0C]'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:text-white border border-white/[0.1] rounded-md cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#FF5A1F]" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => downloadTextFile(previewFilename, previewContent)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:text-white border border-white/[0.1] rounded-md cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Save
              </button>
            </div>
          </div>

          <pre className="p-5 text-xs font-mono leading-relaxed text-zinc-200 overflow-x-auto max-h-[540px] bg-[#0B0D10] whitespace-pre-wrap break-words">
            {previewContent}
          </pre>
        </div>
      </div>
    </section>
  );
};
