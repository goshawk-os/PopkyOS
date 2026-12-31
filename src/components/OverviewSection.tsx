import React, { useState } from 'react';
import { ArrowRight, Download, Monitor, Sliders, HardDrive, Github } from 'lucide-react';
import {
  ASSETS,
  PopkyConfig,
  TWEAKS,
  computeBootMetrics,
  countEnabledTweaks,
} from '../data/popkyData';
import type { ActiveView } from './TopBar';

interface OverviewSectionProps {
  config: PopkyConfig;
  onNavigate: (view: ActiveView) => void;
  onDownloadZip: () => void;
}

export const OverviewSection: React.FC<OverviewSectionProps> = ({
  config,
  onNavigate,
  onDownloadZip,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [gpuImgFailed, setGpuImgFailed] = useState(false);
  const [kernelImgFailed, setKernelImgFailed] = useState(false);

  const boot = computeBootMetrics(config);
  const activeTweaks = countEnabledTweaks(config);

  return (
    <div className="w-full">
      {/* Hero Section */}
      <section className="max-w-[1360px] mx-auto px-5 md:px-8 pt-10 pb-12 md:pt-14 md:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between gap-8">
            <div className="space-y-5">
              <p className="text-xs font-medium text-zinc-400 tracking-wide">
                Arch-based gaming distribution · Zero telemetry · GitHub ISO build
              </p>
              <h1 className="font-display text-[clamp(2.4rem,4.4vw,3.9rem)] font-bold leading-[1.06] tracking-tight text-white">
                Built purely for framerates and instant boot.
              </h1>
              <p className="text-base leading-relaxed text-zinc-400 max-w-[46ch]">
                PopkyOS pairs a tuned custom kernel with pre-installed NVIDIA and AMD drivers,
                Automatic Game Mode, and Steam ready on first login. No background bloat, no
                telemetry, and only Ungoogled Chromium preinstalled alongside Steam.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('desktop')}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#FF5A1F] hover:bg-[#FF6E3A] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Monitor className="w-4 h-4" />
                Launch Live Desktop
              </button>
              <button
                type="button"
                onClick={() => onNavigate('tweaks')}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-zinc-200 hover:text-white border border-white/[0.12] hover:border-white/[0.25] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Configure Kernel Tweaks
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="relative h-full min-h-[300px] lg:min-h-[420px] rounded-xl overflow-hidden border border-white/[0.08] bg-[#111317]">
              {!heroImgFailed ? (
                <img
                  src={ASSETS.heroWorkstation}
                  alt="PopkyOS minimalist dark desktop displayed on a matte-black ultrawide monitor"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#14171D] to-[#090A0C] p-8 text-center">
                  <div>
                    <p className="font-display text-2xl font-bold text-white">PopkyOS</p>
                    <p className="text-sm text-zinc-400 mt-2">
                      Custom linux-popky Wayland desktop
                    </p>
                  </div>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#090A0C]/90 via-[#090A0C]/40 to-transparent pointer-events-none" />
              <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-300">
                <span>Popky Shell · Wayland Direct Scanout</span>
                <span className="font-mono tabular-nums">
                  {config.scheduler} · {config.tickRate} · {boot.total.toFixed(1)}s target boot
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 4-column spec strip below hero split */}
        <div className="mt-10 pt-8 border-t border-white/[0.08] grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          <div>
            <p className="font-mono text-2xl md:text-3xl font-semibold text-white tabular-nums">
              {boot.total.toFixed(1)}s
            </p>
            <p className="text-sm text-zinc-400 mt-1">Estimated cold boot to desktop</p>
          </div>
          <div>
            <p className="font-mono text-2xl md:text-3xl font-semibold text-white tabular-nums">
              {activeTweaks}/{TWEAKS.length}
            </p>
            <p className="text-sm text-zinc-400 mt-1">Low-latency tweaks active in profile</p>
          </div>
          <div>
            <p className="font-mono text-2xl md:text-3xl font-semibold text-white tabular-nums">
              2 apps
            </p>
            <p className="text-sm text-zinc-400 mt-1">Steam and Ungoogled Chromium only</p>
          </div>
          <div>
            <p className="font-mono text-2xl md:text-3xl font-semibold text-white tabular-nums">
              NVIDIA + AMD
            </p>
            <p className="text-sm text-zinc-400 mt-1">Pre-installed drivers out of the box</p>
          </div>
        </div>
      </section>

      {/* Core Engineering Pillars (Asymmetric Bento) */}
      <section className="max-w-[1360px] mx-auto px-5 md:px-8 py-14 border-t border-white/[0.08]">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-medium text-zinc-400 mb-2">System Architecture</p>
          <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-white">
            Engineered down to the scheduler, stripped of everything else.
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Wide feature 1: Custom Kernel */}
          <article className="lg:col-span-2 rounded-xl border border-white/[0.08] bg-[#111317] overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
            <div className="md:col-span-7 p-6 md:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <p className="text-xs text-zinc-400">01. Custom Kernel</p>
                <h3 className="font-display text-2xl font-semibold text-white">
                  linux-popky with {config.scheduler} and NTSync
                </h3>
                <p className="text-sm leading-relaxed text-zinc-400">
                  Compiled specifically for {config.kernelArch} CPUs with full kernel preemption,
                  1000Hz timer ticks, futex2 multi-wait, split-lock mitigation disabled, and
                  built-in NTSync primitives for near-native Proton frame pacing.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-zinc-300 tabular-nums">
                <span>preempt=full</span>
                <span aria-hidden="true">·</span>
                <span>CONFIG_NTSYNC=y</span>
                <span aria-hidden="true">·</span>
                <span>vm.max_map_count=2147483642</span>
              </div>
            </div>
            <div className="md:col-span-5 min-h-[220px] bg-[#0D0F12]">
              {!kernelImgFailed ? (
                <img
                  src={ASSETS.kernelArchitecture}
                  alt="Matte-black workstation motherboard CPU block and ribbed NVMe heatsink"
                  referrerPolicy="no-referrer"
                  onError={() => setKernelImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-zinc-500">
                  linux-popky kernel architecture
                </div>
              )}
            </div>
          </article>

          {/* Narrow feature 2: Automatic Game Mode */}
          <article className="rounded-xl border border-white/[0.08] bg-[#111317] p-6 md:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <p className="text-xs text-zinc-400">02. Automatic Game Mode</p>
              <h3 className="font-display text-2xl font-semibold text-white">
                Zero-input performance switching
              </h3>
              <p className="text-sm leading-relaxed text-zinc-400">
                When Steam or any Vulkan/DXVK title launches, PopkyOS locks the CPU governor to
                performance, pins GPU clocks high, engages Wayland direct scanout, disables sleep,
                and drops audio latency to 2.6 ms automatically.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('desktop')}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#FF5A1F] hover:text-[#FF6E3A] transition-colors cursor-pointer self-start"
            >
              Test in Live Desktop
              <ArrowRight className="w-4 h-4" />
            </button>
          </article>

          {/* Narrow feature 3: Popky Store */}
          <article className="rounded-xl border border-white/[0.08] bg-[#111317] p-6 md:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <p className="text-xs text-zinc-400">03. Popky Store</p>
              <h3 className="font-display text-2xl font-semibold text-white">
                AUR, Flatpak, and AppImage unified
              </h3>
              <p className="text-sm leading-relaxed text-zinc-400">
                Because the base image ships zero extra bloat beyond Steam and Ungoogled Chromium,
                install everything else on demand from one clean storefront covering AUR packages,
                sandboxed Flatpaks, and portable AppImages.
              </p>
            </div>
            <div className="text-xs font-mono text-zinc-400">
              yay · flatpak · appimage-integrate
            </div>
          </article>

          {/* Wide feature 4: Dual GPU Stack */}
          <article className="lg:col-span-2 rounded-xl border border-white/[0.08] bg-[#111317] overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
            <div className="md:col-span-5 min-h-[220px] bg-[#0D0F12] order-2 md:order-1">
              {!gpuImgFailed ? (
                <img
                  src={ASSETS.gpuEngineering}
                  alt="Precision matte-black GPU cooling fins and copper heatpipes on slate"
                  referrerPolicy="no-referrer"
                  onError={() => setGpuImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-zinc-500">
                  NVIDIA and AMD dual graphics stack
                </div>
              )}
            </div>
            <div className="md:col-span-7 p-6 md:p-8 flex flex-col justify-between gap-6 order-1 md:order-2">
              <div className="space-y-3">
                <p className="text-xs text-zinc-400">04. Graphics Drivers</p>
                <h3 className="font-display text-2xl font-semibold text-white">
                  Full NVIDIA and AMD support on first boot
                </h3>
                <p className="text-sm leading-relaxed text-zinc-400">
                  Hardware detection automatically loads nvidia-open-dkms with DRM modeset, fbdev,
                  and GSP firmware for GeForce cards, or Mesa RADV with ACO shader compilation and
                  unlocked overdrive curves for Radeon GPUs.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-zinc-300">
                <span>nvidia-open-dkms</span>
                <span aria-hidden="true">·</span>
                <span>Mesa RADV / ACO</span>
                <span aria-hidden="true">·</span>
                <span>VRR / Explicit Sync</span>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* Open Engineering Milestone + Interactive Tools Row */}
      <section className="max-w-[1360px] mx-auto px-5 md:px-8 py-14 border-t border-white/[0.08]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Missing feature disclosure */}
          <div className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#111317] p-6 md:p-8 space-y-4">
            <p className="text-xs font-medium text-[#FF5A1F]">Open GitHub Milestone</p>
            <h2 className="font-display text-2xl font-semibold text-white">
              Automated Backup System is the one missing piece.
            </h2>
            <p className="text-sm leading-relaxed text-zinc-400">
              Everything else in PopkyOS is defined and ready for compilation. Automated Btrfs
              snapshots and encrypted /home backups are intentionally left out of the initial
              release so the team can track, design, and ship them cleanly via GitHub Issues.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('github')}
              className="inline-flex items-center gap-2 text-sm font-medium text-white hover:text-[#FF5A1F] transition-colors cursor-pointer pt-1"
            >
              <Github className="w-4 h-4" />
              Inspect GitHub Issue Template
            </button>
          </div>

          {/* Direct workflow launch cards */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-5">
            <button
              type="button"
              onClick={() => onNavigate('tweaks')}
              className="text-left rounded-xl border border-white/[0.08] bg-[#111317] hover:border-white/[0.2] p-6 transition-colors cursor-pointer flex flex-col justify-between gap-6"
            >
              <Sliders className="w-5 h-5 text-[#FF5A1F]" />
              <div>
                <h3 className="font-display text-lg font-semibold text-white">Tweak Matrix</h3>
                <p className="text-sm text-zinc-400 mt-1.5">
                  Toggle {TWEAKS.length} real kernel, GPU, memory, network, and boot tweaks.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('installer')}
              className="text-left rounded-xl border border-white/[0.08] bg-[#111317] hover:border-white/[0.2] p-6 transition-colors cursor-pointer flex flex-col justify-between gap-6"
            >
              <HardDrive className="w-5 h-5 text-[#FF5A1F]" />
              <div>
                <h3 className="font-display text-lg font-semibold text-white">
                  Minimalist Installer
                </h3>
                <p className="text-sm text-zinc-400 mt-1.5">
                  Walk through the 4-step disk, GPU driver, and user setup flow.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onDownloadZip}
              className="text-left rounded-xl border border-white/[0.08] bg-[#111317] hover:border-white/[0.2] p-6 transition-colors cursor-pointer flex flex-col justify-between gap-6"
            >
              <Download className="w-5 h-5 text-[#FF5A1F]" />
              <div>
                <h3 className="font-display text-lg font-semibold text-white">Download Repo ZIP</h3>
                <p className="text-sm text-zinc-400 mt-1.5">
                  Export archiso configs and GitHub Actions YAML ready to compile.
                </p>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="max-w-[1360px] mx-auto px-5 md:px-8 py-10 border-t border-white/[0.08] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-zinc-500">
        <div className="flex items-center gap-3">
          <span className="font-display font-semibold text-zinc-200">PopkyOS</span>
          <span aria-hidden="true">·</span>
          <span>Open-source gaming Linux blueprint</span>
        </div>
        <div className="flex flex-wrap items-center gap-6">
          <button
            type="button"
            onClick={() => onNavigate('desktop')}
            className="hover:text-zinc-200 transition-colors cursor-pointer"
          >
            Live Desktop
          </button>
          <button
            type="button"
            onClick={() => onNavigate('tweaks')}
            className="hover:text-zinc-200 transition-colors cursor-pointer"
          >
            Tweaks
          </button>
          <button
            type="button"
            onClick={() => onNavigate('installer')}
            className="hover:text-zinc-200 transition-colors cursor-pointer"
          >
            Installer
          </button>
          <button
            type="button"
            onClick={() => onNavigate('github')}
            className="hover:text-zinc-200 transition-colors cursor-pointer"
          >
            GitHub Build
          </button>
        </div>
      </footer>
    </div>
  );
};
