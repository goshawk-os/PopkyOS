export const ASSETS = {
  heroWorkstation: '/src/assets/images/popky_hero_workstation_1798721555328.jpg',
  desktopWallpaper: '/src/assets/images/popky_desktop_wallpaper_1798721556018.jpg',
  gpuEngineering: '/src/assets/images/popky_gpu_engineering_1798721557621.jpg',
  kernelArchitecture: '/src/assets/images/popky_kernel_architecture_1798721557908.jpg',
} as const;

export type GpuProfile = 'dual' | 'nvidia' | 'amd';
export type FilesystemType = 'btrfs' | 'ext4';
export type AppSource = 'AUR' | 'Flatpak' | 'AppImage';

export interface TweakItem {
  id: string;
  category: 'kernel' | 'gpu' | 'memory' | 'latency' | 'boot';
  name: string;
  summary: string;
  configKey: string;
  configValue: string;
  impact: string;
  risk: 'safe' | 'tuned' | 'advanced';
  defaultEnabled: boolean;
  gpuScope?: 'all' | 'nvidia' | 'amd';
}

export interface PopkyConfig {
  gpuProfile: GpuProfile;
  filesystem: FilesystemType;
  hostname: string;
  username: string;
  kernelArch: 'x86-64-v3' | 'x86-64-v4' | 'native';
  tickRate: '1000Hz' | '500Hz' | '250Hz';
  scheduler: 'BORE' | 'sched_ext (scx_lavd)' | 'EEVDF';
  enabledTweaks: Record<string, boolean>;
  autoGameMode: boolean;
}

export const TWEAK_CATEGORIES: { id: TweakItem['category']; label: string; description: string }[] = [
  {
    id: 'kernel',
    label: 'Kernel & Scheduler',
    description: 'Custom linux-popky build flags, preemption model, and Wine synchronization primitives.',
  },
  {
    id: 'gpu',
    label: 'Graphics Stack',
    description: 'Pre-installed NVIDIA Open/Proprietary and AMD RADV/ACO driver policies.',
  },
  {
    id: 'memory',
    label: 'Memory & Storage',
    description: 'Virtual memory tuning, compressed zram swap, and NVMe queue scheduling.',
  },
  {
    id: 'latency',
    label: 'Input, Audio & Network',
    description: 'PipeWire real-time quantum, TCP congestion control, and IRQ affinity routing.',
  },
  {
    id: 'boot',
    label: 'Boot Pipeline',
    description: 'systemd-boot tuning, minimal initramfs compression, and silent target parallelization.',
  },
];

export const TWEAKS: TweakItem[] = [
  // Kernel & Scheduler
  {
    id: 'preempt_full',
    category: 'kernel',
    name: 'Full Kernel Preemption',
    summary: 'Allows task preemption inside critical kernel paths to cut worst-case frame spikes.',
    configKey: 'preempt',
    configValue: 'full',
    impact: 'Lower 1% frame-time jitter',
    risk: 'safe',
    defaultEnabled: true,
  },
  {
    id: 'ntsync',
    category: 'kernel',
    name: 'In-Kernel NTSync Driver',
    summary: 'Replaces wineserver IPC locking with native NT synchronization primitives for Proton.',
    configKey: 'CONFIG_NTSYNC',
    configValue: 'y',
    impact: 'Higher Proton throughput',
    risk: 'safe',
    defaultEnabled: true,
  },
  {
    id: 'futex2',
    category: 'kernel',
    name: 'Futex2 Multi-Wait',
    summary: 'Enables futex_waitv syscalls so DirectX/Vulkan games synchronize worker threads cleanly.',
    configKey: 'CONFIG_FUTEX',
    configValue: 'y',
    impact: 'Reduced CPU lock contention',
    risk: 'safe',
    defaultEnabled: true,
  },
  {
    id: 'split_lock_off',
    category: 'kernel',
    name: 'Disable Split-Lock Mitigation',
    summary: 'Removes kernel sleep penalties triggered by legacy Windows anti-cheat and game engines.',
    configKey: 'split_lock_detect',
    configValue: 'off',
    impact: 'Eliminates micro-stutters',
    risk: 'tuned',
    defaultEnabled: true,
  },
  {
    id: 'mitigations_off',
    category: 'kernel',
    name: 'Disable CPU Speculative Mitigations',
    summary: 'Turns off Spectre/Meltdown software guards for dedicated offline or LAN gaming rigs.',
    configKey: 'mitigations',
    configValue: 'off',
    impact: 'Up to +5% syscall speed (reduces security)',
    risk: 'advanced',
    defaultEnabled: false,
  },

  // Graphics Stack
  {
    id: 'nvidia_modeset',
    category: 'gpu',
    name: 'NVIDIA DRM Modeset & FBDev',
    summary: 'Enables atomic Wayland presentation, explicit sync, and tear-free direct scanout.',
    configKey: 'nvidia-drm.modeset=1 nvidia-drm.fbdev',
    configValue: '1',
    impact: 'Zero-tearing Wayland frames',
    risk: 'safe',
    defaultEnabled: true,
    gpuScope: 'nvidia',
  },
  {
    id: 'nvidia_gsp_pat',
    category: 'gpu',
    name: 'NVIDIA UsePageAttributeTable & GSP',
    summary: 'Enables write-combining PCIe memory paths and GSP firmware offloading on RTX cards.',
    configKey: 'NVreg_UsePageAttributeTable=1 NVreg_EnableGpuFirmware',
    configValue: '1',
    impact: 'Faster VRAM transfers',
    risk: 'safe',
    defaultEnabled: true,
    gpuScope: 'nvidia',
  },
  {
    id: 'amd_ppfeaturemask',
    category: 'gpu',
    name: 'AMD Full Overdrive Power Mask',
    summary: 'Unlocks manual clock, fan, and undervolt curves inside /sys/class/drm for RDNA GPUs.',
    configKey: 'amdgpu.ppfeaturemask',
    configValue: '0xffffffff',
    impact: 'Unlocks GPU curve tuning',
    risk: 'tuned',
    defaultEnabled: true,
    gpuScope: 'amd',
  },
  {
    id: 'amd_radv_aco',
    category: 'gpu',
    name: 'Mesa RADV with ACO Compiler',
    summary: 'Pre-configures Valve’s low-latency ACO shader compiler and GPL pipeline caching.',
    configKey: 'RADV_PERFTEST',
    configValue: 'gpl',
    impact: 'Fast shader compilation',
    risk: 'safe',
    defaultEnabled: true,
    gpuScope: 'amd',
  },
  {
    id: 'direct_scanout',
    category: 'gpu',
    name: 'Wayland Direct Scanout & VRR',
    summary: 'Bypasses desktop composition when fullscreen games run, supporting FreeSync and G-Sync.',
    configKey: 'POPKY_DIRECT_SCANOUT',
    configValue: '1',
    impact: '1 frame lower display latency',
    risk: 'safe',
    defaultEnabled: true,
  },

  // Memory & Storage
  {
    id: 'max_map_count',
    category: 'memory',
    name: 'Expanded Virtual Map Limit',
    summary: 'Raises vm.max_map_count so large Unreal Engine and Proton titles avoid out-of-memory crashes.',
    configKey: 'vm.max_map_count',
    configValue: '2147483642',
    impact: 'Prevents AAA game crashes',
    risk: 'safe',
    defaultEnabled: true,
  },
  {
    id: 'swappiness_zram',
    category: 'memory',
    name: 'ZRAM LZ4 & Low Swappiness',
    summary: 'Keeps active game assets in physical RAM while compressing cold pages in memory with LZ4.',
    configKey: 'vm.swappiness',
    configValue: '10',
    impact: 'Consistent asset streaming',
    risk: 'safe',
    defaultEnabled: true,
  },
  {
    id: 'thp_madvise',
    category: 'memory',
    name: 'Transparent Hugepages (madvise)',
    summary: 'Avoids global compaction stalls while allowing games that request hugepages to use them.',
    configKey: 'transparent_hugepage',
    configValue: 'madvise',
    impact: 'Lower TLB misses, no stalls',
    risk: 'safe',
    defaultEnabled: true,
  },
  {
    id: 'nvme_kyber',
    category: 'memory',
    name: 'NVMe Low-Latency I/O (none/kyber)',
    summary: 'Disables legacy spinning-disk queuing on PCIe NVMe drives for direct hardware submission.',
    configKey: 'ACTION=="add|change", KERNEL=="nvme[0-9]n[0-9]", ATTR{queue/scheduler}',
    configValue: 'none',
    impact: 'Faster level loading',
    risk: 'safe',
    defaultEnabled: true,
  },
  {
    id: 'dirty_bytes',
    category: 'memory',
    name: 'Bounded Dirty Writeback',
    summary: 'Flushes disk writes in small steady chunks instead of stalling frames during big installs.',
    configKey: 'vm.dirty_bytes',
    configValue: '268435456',
    impact: 'Smoother background writes',
    risk: 'safe',
    defaultEnabled: true,
  },

  // Input, Audio & Network
  {
    id: 'tcp_bbr',
    category: 'latency',
    name: 'TCP BBR Congestion Control',
    summary: 'Replaces CUBIC with BBR paired with fq_codel to keep multiplayer ping flat under load.',
    configKey: 'net.ipv4.tcp_congestion_control',
    configValue: 'bbr',
    impact: 'Lower bufferbloat spikes',
    risk: 'safe',
    defaultEnabled: true,
  },
  {
    id: 'pipewire_quantum',
    category: 'latency',
    name: 'PipeWire 128-Sample Quantum',
    summary: 'Locks real-time audio scheduling buffer to ~2.6ms at 48kHz without crackles.',
    configKey: 'default.clock.force-quantum',
    configValue: '128',
    impact: '2.6ms audio round-trip',
    risk: 'tuned',
    defaultEnabled: true,
  },
  {
    id: 'net_buffers',
    category: 'latency',
    name: '16MB Socket Buffers',
    summary: 'Widens UDP/TCP receive queues for Steam downloads and high-tickrate competitive servers.',
    configKey: 'net.core.rmem_max',
    configValue: '16777216',
    impact: 'Faster Steam downloads',
    risk: 'safe',
    defaultEnabled: true,
  },
  {
    id: 'pcie_aspm_perf',
    category: 'latency',
    name: 'PCIe ASPM Performance Policy',
    summary: 'Prevents GPU and NVMe links from downshifting into low-power L1 sleep states mid-session.',
    configKey: 'pcie_aspm.policy',
    configValue: 'performance',
    impact: 'Instant PCIe wake latency',
    risk: 'tuned',
    defaultEnabled: true,
  },
  {
    id: 'usb_autosuspend_off',
    category: 'latency',
    name: 'Disable USB Autosuspend',
    summary: 'Keeps high-polling gaming mice, DACs, and controllers awake at full 1000Hz–4000Hz rates.',
    configKey: 'usbcore.autosuspend',
    configValue: '-1',
    impact: 'Zero wireless wake delay',
    risk: 'safe',
    defaultEnabled: true,
  },

  // Boot Pipeline
  {
    id: 'systemd_boot_zero',
    category: 'boot',
    name: 'Zero-Delay systemd-boot',
    summary: 'Skips bootloader menu delay unless Space is held during power-on.',
    configKey: 'timeout',
    configValue: '0',
    impact: '-2.0s cold boot',
    risk: 'safe',
    defaultEnabled: true,
  },
  {
    id: 'nowatchdog',
    category: 'boot',
    name: 'Disable Hardware Watchdogs',
    summary: 'Turns off iTCO/SP5100 watchdog timers that add wait overhead to boot and power-off.',
    configKey: 'nowatchdog',
    configValue: '1',
    impact: '-0.6s boot and shutdown',
    risk: 'safe',
    defaultEnabled: true,
  },
  {
    id: 'booster_initramfs',
    category: 'boot',
    name: 'Host-Only LZ4 Initramfs',
    summary: 'Builds a stripped initramfs containing strictly local NVMe, filesystem, and GPU modules.',
    configKey: 'COMPRESSION',
    configValue: 'lz4',
    impact: '-1.1s kernel handoff',
    risk: 'safe',
    defaultEnabled: true,
  },
  {
    id: 'no_wait_online',
    category: 'boot',
    name: 'Async Network Initialization',
    summary: 'Launches the desktop immediately while Ethernet/Wi-Fi negotiates in the background.',
    configKey: 'systemctl disable NetworkManager-wait-online.service',
    configValue: 'enabled',
    impact: '-1.8s userspace ready',
    risk: 'safe',
    defaultEnabled: true,
  },
];

export const DEFAULT_CONFIG: PopkyConfig = {
  gpuProfile: 'dual',
  filesystem: 'btrfs',
  hostname: 'popky-rig',
  username: 'player',
  kernelArch: 'x86-64-v3',
  tickRate: '1000Hz',
  scheduler: 'BORE',
  enabledTweaks: TWEAKS.reduce<Record<string, boolean>>((acc, tweak) => {
    acc[tweak.id] = tweak.defaultEnabled;
    return acc;
  }, {}),
  autoGameMode: true,
};

export interface StoreApp {
  id: string;
  name: string;
  source: AppSource;
  packageId: string;
  category: 'Gaming' | 'Voice' | 'Streaming' | 'Creation' | 'Utilities';
  version: string;
  size: string;
  summary: string;
  installCmd: string;
  preinstalled?: boolean;
}

export const STORE_APPS: StoreApp[] = [
  {
    id: 'steam',
    name: 'Steam',
    source: 'AUR',
    packageId: 'steam-native-runtime',
    category: 'Gaming',
    version: '1.0.0.81',
    size: '412 MB',
    summary: 'Pre-configured with Proton-GE, Gamescope, MangoHud, and Automatic Game Mode hooks.',
    installCmd: 'pacman -S steam gamescope mangohud',
    preinstalled: true,
  },
  {
    id: 'ungoogled-chromium',
    name: 'Ungoogled Chromium',
    source: 'AUR',
    packageId: 'ungoogled-chromium-bin',
    category: 'Utilities',
    version: '132.0.6834',
    size: '286 MB',
    summary: 'The only preinstalled third-party app. Privacy-hardened browser with Google telemetry stripped.',
    installCmd: 'yay -S ungoogled-chromium-bin',
    preinstalled: true,
  },
  {
    id: 'vesktop',
    name: 'Vesktop',
    source: 'AUR',
    packageId: 'vesktop-bin',
    category: 'Voice',
    version: '1.5.5',
    size: '118 MB',
    summary: 'Lightweight Discord client with native Wayland screen sharing and PipeWire audio.',
    installCmd: 'yay -S vesktop-bin',
  },
  {
    id: 'heroic',
    name: 'Heroic Games Launcher',
    source: 'Flatpak',
    packageId: 'com.heroicgameslauncher.hgl',
    category: 'Gaming',
    version: '2.16.1',
    size: '164 MB',
    summary: 'Clean open-source launcher for GOG, Epic Games, and Amazon Prime libraries.',
    installCmd: 'flatpak install flathub com.heroicgameslauncher.hgl',
  },
  {
    id: 'obs-studio',
    name: 'OBS Studio',
    source: 'Flatpak',
    packageId: 'com.obsproject.Studio',
    category: 'Streaming',
    version: '31.0.1',
    size: '295 MB',
    summary: 'Hardware-accelerated recording and streaming with NVENC AV1 and VAAPI pipelines.',
    installCmd: 'flatpak install flathub com.obsproject.Studio',
  },
  {
    id: 'protonup-qt',
    name: 'ProtonUp-Qt',
    source: 'AppImage',
    packageId: 'ProtonUp-Qt-2.11.0-x86_64.AppImage',
    category: 'Gaming',
    version: '2.11.0',
    size: '84 MB',
    summary: 'Manage GE-Proton, Luxtorpeda, and Wine-GE compatibility builds across launchers.',
    installCmd: 'popky-store install --appimage ProtonUp-Qt',
  },
  {
    id: 'goverlay',
    name: 'GOverlay',
    source: 'AUR',
    packageId: 'goverlay-git',
    category: 'Utilities',
    version: '1.2.1',
    size: '42 MB',
    summary: 'Visual editor for MangoHud frame-time graphs, vkBasalt sharpening, and FSR scaling.',
    installCmd: 'yay -S goverlay-git',
  },
  {
    id: 'prismlauncher',
    name: 'Prism Launcher',
    source: 'Flatpak',
    packageId: 'org.prismlauncher.PrismLauncher',
    category: 'Gaming',
    version: '9.2',
    size: '68 MB',
    summary: 'Fast custom Minecraft instance manager with native modpack and JVM flag tuning.',
    installCmd: 'flatpak install flathub org.prismlauncher.PrismLauncher',
  },
  {
    id: 'blender',
    name: 'Blender',
    source: 'AppImage',
    packageId: 'Blender-4.3.2-linux-x64.AppImage',
    category: 'Creation',
    version: '4.3.2',
    size: '372 MB',
    summary: 'Portable 3D modeling and rendering suite using OptiX (NVIDIA) or HIP (AMD).',
    installCmd: 'popky-store install --appimage Blender-4.3.2',
  },
  {
    id: 'lact',
    name: 'LACT GPU Control',
    source: 'AUR',
    packageId: 'lact',
    category: 'Utilities',
    version: '0.6.0',
    size: '28 MB',
    summary: 'Hardware fan curves, power cap, and clock offset controls for AMD and NVIDIA cards.',
    installCmd: 'yay -S lact',
  },
  {
    id: 'keepassxc',
    name: 'KeePassXC',
    source: 'AppImage',
    packageId: 'KeePassXC-2.7.9-x86_64.AppImage',
    category: 'Utilities',
    version: '2.7.9',
    size: '54 MB',
    summary: 'Offline encrypted password vault with zero cloud accounts or telemetry.',
    installCmd: 'popky-store install --appimage KeePassXC',
  },
  {
    id: 'lutris',
    name: 'Lutris',
    source: 'Flatpak',
    packageId: 'net.lutris.Lutris',
    category: 'Gaming',
    version: '0.5.18',
    size: '132 MB',
    summary: 'Unified library manager for classic PC titles, emulators, and custom Wine prefixes.',
    installCmd: 'flatpak install flathub net.lutris.Lutris',
  },
];

export interface SteamGameEntry {
  id: string;
  title: string;
  runtime: string;
  launchArgs: string;
  targetFps: number;
  latencyMs: string;
  diskSize: string;
}

export const STEAM_LIBRARY: SteamGameEntry[] = [
  {
    id: 'cyber-arena',
    title: 'Counter-Strike 2',
    runtime: 'Native Linux Vulkan',
    launchArgs: 'gamemoderun mangohud %command% -vulkan -nojoy',
    targetFps: 420,
    latencyMs: '4.1 ms',
    diskSize: '34.2 GB',
  },
  {
    id: 'cyberpunk',
    title: 'Cyberpunk 2077',
    runtime: 'Proton-GE 9-22 + NTSync',
    launchArgs: 'gamemoderun PROTON_ENABLE_NVAPI=1 %command%',
    targetFps: 144,
    latencyMs: '8.4 ms',
    diskSize: '72.6 GB',
  },
  {
    id: 'elden-ring',
    title: 'Elden Ring',
    runtime: 'Proton-GE 9-22 + VRR',
    launchArgs: 'gamemoderun gamescope -W 2560 -H 1440 -r 165 -- %command%',
    targetFps: 60,
    latencyMs: '9.2 ms',
    diskSize: '66.8 GB',
  },
  {
    id: 'hades-ii',
    title: 'Hades II',
    runtime: 'Proton-GE 9-22',
    launchArgs: 'gamemoderun %command%',
    targetFps: 240,
    latencyMs: '3.8 ms',
    diskSize: '12.4 GB',
  },
];

export function computeBootMetrics(config: PopkyConfig) {
  const firmware = 0.8;
  const loader = config.enabledTweaks.systemd_boot_zero ? 0.2 : 2.2;
  const kernel =
    (config.enabledTweaks.booster_initramfs ? 0.9 : 2.0) +
    (config.enabledTweaks.nowatchdog ? 0.0 : 0.6);
  const userspace = config.enabledTweaks.no_wait_online ? 1.5 : 3.3;
  const total = Number((firmware + loader + kernel + userspace).toFixed(1));

  return {
    firmware,
    loader,
    kernel: Number(kernel.toFixed(1)),
    userspace,
    total,
  };
}

export function countEnabledTweaks(config: PopkyConfig): number {
  return TWEAKS.filter((t) => config.enabledTweaks[t.id]).length;
}
