import React, { useEffect, useState } from 'react';
import { Check, ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { FilesystemType, GpuProfile, PopkyConfig, computeBootMetrics } from '../data/popkyData';
import type { ActiveView } from './TopBar';

interface InstallerSectionProps {
  config: PopkyConfig;
  onUpdateConfig: (patch: Partial<PopkyConfig>) => void;
  onNavigate: (view: ActiveView) => void;
}

const INSTALL_STAGES = [
  'Partitioning NVMe target and writing systemd-boot ESP',
  'Extracting zero-bloat PopkyOS squashfs base system',
  'Installing linux-popky kernel and minimal LZ4 initramfs',
  'Configuring NVIDIA Open DKMS and AMD Mesa RADV/ACO drivers',
  'Pre-seeding Steam, Proton-GE, Gamescope, and Ungoogled Chromium',
  'Applying sysctl low-latency tuning and Automatic Game Mode rules',
];

export const InstallerSection: React.FC<InstallerSectionProps> = ({
  config,
  onUpdateConfig,
  onNavigate,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [installing, setInstalling] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [done, setDone] = useState(false);
  const [selectedDisk, setSelectedDisk] = useState('/dev/nvme0n1 — 1 TB NVMe PCIe 4.0');

  const boot = computeBootMetrics(config);

  useEffect(() => {
    if (!installing) return;
    if (stageIndex >= INSTALL_STAGES.length) {
      setInstalling(false);
      setDone(true);
      return;
    }
    const timer = window.setTimeout(() => {
      setStageIndex((prev) => prev + 1);
    }, 520);
    return () => window.clearTimeout(timer);
  }, [installing, stageIndex]);

  const startInstall = () => {
    setDone(false);
    setStageIndex(0);
    setInstalling(true);
  };

  const resetInstaller = () => {
    setInstalling(false);
    setDone(false);
    setStageIndex(0);
    setStep(1);
  };

  const progressPct = Math.round((stageIndex / INSTALL_STAGES.length) * 100);

  return (
    <section className="max-w-[980px] mx-auto px-5 md:px-8 py-10 md:py-14">
      <div className="mb-8">
        <p className="text-xs font-medium text-zinc-400 mb-1.5">PopkyOS Minimalist Installer</p>
        <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-white">
          Four clean steps from USB to Steam.
        </h1>
        <p className="text-sm text-zinc-400 mt-2">
          No telemetry prompts, no bloated package checklists, and no manual driver hunting.
        </p>
      </div>

      {/* Step Indicator */}
      <div className="grid grid-cols-4 gap-3 mb-8">
        {[
          { num: 1, label: 'Welcome' },
          { num: 2, label: 'Storage' },
          { num: 3, label: 'Drivers & User' },
          { num: 4, label: 'Install' },
        ].map((item) => {
          const active = step === item.num;
          const completed = step > item.num || done;
          return (
            <button
              key={item.num}
              type="button"
              disabled={installing}
              onClick={() => !installing && setStep(item.num as 1 | 2 | 3 | 4)}
              className="text-left pb-3 border-b-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
              style={{
                borderColor: active
                  ? '#FF5A1F'
                  : completed
                  ? 'rgba(255,255,255,0.4)'
                  : 'rgba(255,255,255,0.1)',
              }}
            >
              <span className="text-xs font-mono text-zinc-500 tabular-nums">0{item.num}</span>
              <p
                className={`text-sm font-medium mt-0.5 ${
                  active ? 'text-white' : completed ? 'text-zinc-300' : 'text-zinc-500'
                }`}
              >
                {item.label}
              </p>
            </button>
          );
        })}
      </div>

      {/* Installer Card */}
      <div className="rounded-xl border border-white/[0.1] bg-[#111317] p-6 md:p-8 min-h-[380px] flex flex-col justify-between gap-8">
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-2xl font-semibold text-white">
                Hardware ready for PopkyOS
              </h2>
              <p className="text-sm text-zinc-400 mt-1.5">
                Pre-flight verification confirms UEFI boot mode, NVMe storage, and supported graphics
                hardware.
              </p>
            </div>
            <div className="divide-y divide-white/[0.06] text-sm">
              <div className="py-3 flex items-center justify-between gap-4">
                <span className="text-zinc-400">Bootloader Mode</span>
                <span className="font-mono text-zinc-100">UEFI x86_64 · systemd-boot</span>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <span className="text-zinc-400">Kernel Image</span>
                <span className="font-mono text-zinc-100">
                  linux-popky ({config.scheduler} · {config.tickRate})
                </span>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <span className="text-zinc-400">Preinstalled Software</span>
                <span className="text-zinc-100">Steam, Ungoogled Chromium, Popky Store</span>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <span className="text-zinc-400">Automated Backups</span>
                <span className="text-[#FF5A1F]">Not yet included (planned milestone)</span>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-2xl font-semibold text-white">
                Target disk and filesystem
              </h2>
              <p className="text-sm text-zinc-400 mt-1.5">
                Choose your installation drive and root filesystem layout.
              </p>
            </div>

            <div className="space-y-2">
              <label htmlFor="disk-select" className="block text-xs font-medium text-zinc-400">
                Installation Drive
              </label>
              <select
                id="disk-select"
                value={selectedDisk}
                onChange={(e) => setSelectedDisk(e.target.value)}
                className="w-full px-4 py-3 text-sm bg-[#0B0D10] border border-white/[0.12] rounded-lg text-white font-mono"
              >
                <option value="/dev/nvme0n1 — 1 TB NVMe PCIe 4.0">
                  /dev/nvme0n1 — 1 TB NVMe PCIe 4.0
                </option>
                <option value="/dev/nvme1n1 — 2 TB NVMe PCIe 4.0">
                  /dev/nvme1n1 — 2 TB NVMe PCIe 4.0
                </option>
                <option value="/dev/sda — 1 TB SATA SSD">/dev/sda — 1 TB SATA SSD</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(
                [
                  {
                    id: 'btrfs',
                    name: 'Btrfs (Recommended)',
                    note: 'Subvolume-ready so automated snapshot backups can be added seamlessly in a future release.',
                  },
                  {
                    id: 'ext4',
                    name: 'ext4 (Classic)',
                    note: 'Battle-tested, minimal overhead, direct writeback performance on single NVMe rigs.',
                  },
                ] as { id: FilesystemType; name: string; note: string }[]
              ).map((fs) => (
                <button
                  key={fs.id}
                  type="button"
                  onClick={() => onUpdateConfig({ filesystem: fs.id })}
                  className={`text-left p-5 rounded-lg border transition-colors cursor-pointer ${
                    config.filesystem === fs.id
                      ? 'border-[#FF5A1F] bg-[#FF5A1F]/[0.08]'
                      : 'border-white/[0.1] bg-[#0B0D10] hover:border-white/[0.2]'
                  }`}
                >
                  <p className="text-sm font-semibold text-white">{fs.name}</p>
                  <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">{fs.note}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-2xl font-semibold text-white">
                Graphics driver profile and account
              </h2>
              <p className="text-sm text-zinc-400 mt-1.5">
                Both NVIDIA and AMD drivers can be baked in, or pick a lean single-vendor profile.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(
                [
                  { id: 'dual', label: 'Dual (NVIDIA + AMD)', sub: 'Universal ISO image' },
                  { id: 'nvidia', label: 'NVIDIA Open DKMS', sub: 'Turing / Ampere / Ada / Blackwell' },
                  { id: 'amd', label: 'AMD Mesa RADV', sub: 'ACO compiler + overdrive' },
                ] as { id: GpuProfile; label: string; sub: string }[]
              ).map((gpu) => (
                <button
                  key={gpu.id}
                  type="button"
                  onClick={() => onUpdateConfig({ gpuProfile: gpu.id })}
                  className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                    config.gpuProfile === gpu.id
                      ? 'border-[#FF5A1F] bg-[#FF5A1F]/[0.08]'
                      : 'border-white/[0.1] bg-[#0B0D10] hover:border-white/[0.2]'
                  }`}
                >
                  <p className="text-sm font-semibold text-white">{gpu.label}</p>
                  <p className="text-xs text-zinc-400 mt-1">{gpu.sub}</p>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="hostname-input" className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Hostname
                </label>
                <input
                  id="hostname-input"
                  type="text"
                  value={config.hostname}
                  onChange={(e) =>
                    onUpdateConfig({
                      hostname: e.target.value.replace(/[^a-zA-Z0-9-]/g, '').toLowerCase() || 'popky-rig',
                    })
                  }
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#0B0D10] border border-white/[0.12] rounded-lg text-white"
                />
              </div>
              <div>
                <label htmlFor="username-input" className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Username
                </label>
                <input
                  id="username-input"
                  type="text"
                  value={config.username}
                  onChange={(e) =>
                    onUpdateConfig({
                      username: e.target.value.replace(/[^a-z0-9_-]/g, '').toLowerCase() || 'player',
                    })
                  }
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#0B0D10] border border-white/[0.12] rounded-lg text-white"
                />
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6">
            {!installing && !done && (
              <>
                <div>
                  <h2 className="font-display text-2xl font-semibold text-white">
                    Ready to install PopkyOS
                  </h2>
                  <p className="text-sm text-zinc-400 mt-1.5">
                    Review your configuration below. No extra third-party apps will be installed.
                  </p>
                </div>
                <div className="divide-y divide-white/[0.06] text-sm">
                  <div className="py-2.5 flex justify-between gap-4">
                    <span className="text-zinc-400">Target</span>
                    <span className="font-mono text-zinc-100">{selectedDisk}</span>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <span className="text-zinc-400">Filesystem</span>
                    <span className="font-mono text-zinc-100">{config.filesystem}</span>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <span className="text-zinc-400">GPU Stack</span>
                    <span className="font-mono text-zinc-100">{config.gpuProfile.toUpperCase()}</span>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <span className="text-zinc-400">Account</span>
                    <span className="font-mono text-zinc-100">
                      {config.username}@{config.hostname}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <span className="text-zinc-400">Estimated Boot</span>
                    <span className="font-mono text-zinc-100 tabular-nums">
                      {boot.total.toFixed(1)}s
                    </span>
                  </div>
                </div>
              </>
            )}

            {(installing || done) && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl font-semibold text-white">
                    {done ? 'PopkyOS installed' : 'Installing PopkyOS...'}
                  </h2>
                  <span className="font-mono text-sm text-[#FF5A1F] tabular-nums">
                    {progressPct}%
                  </span>
                </div>

                <div className="h-2 rounded-full bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full bg-[#FF5A1F] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                <div className="space-y-2.5 pt-2">
                  {INSTALL_STAGES.map((label, idx) => {
                    const completed = idx < stageIndex;
                    const current = idx === stageIndex && installing;
                    return (
                      <div key={label} className="flex items-center gap-3 text-sm">
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-xs ${
                            completed
                              ? 'bg-[#FF5A1F] text-white'
                              : current
                              ? 'border border-[#FF5A1F] text-[#FF5A1F]'
                              : 'border border-white/[0.15] text-zinc-600'
                          }`}
                        >
                          {completed ? <Check className="w-3 h-3" /> : idx + 1}
                        </span>
                        <span
                          className={
                            completed || current ? 'text-zinc-100' : 'text-zinc-500'
                          }
                        >
                          {label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="pt-5 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          {done ? (
            <>
              <button
                type="button"
                onClick={resetInstaller}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-zinc-300 hover:text-white border border-white/[0.12] rounded-md cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Run Again
              </button>
              <button
                type="button"
                onClick={() => onNavigate('desktop')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#FF5A1F] hover:bg-[#FF6E3A] rounded-md cursor-pointer"
              >
                Boot into PopkyOS Desktop
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={step === 1 || installing}
                onClick={() => setStep((s) => Math.max(1, s - 1) as 1 | 2 | 3 | 4)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-zinc-300 hover:text-white border border-white/[0.12] rounded-md disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>

              {step < 4 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.min(4, s + 1) as 1 | 2 | 3 | 4)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#FF5A1F] hover:bg-[#FF6E3A] rounded-md cursor-pointer"
                >
                  Continue
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={installing}
                  onClick={startInstall}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#FF5A1F] hover:bg-[#FF6E3A] rounded-md disabled:opacity-60 cursor-pointer"
                >
                  {installing ? 'Installing...' : 'Start Installation'}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
};
