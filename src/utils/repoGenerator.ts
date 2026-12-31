import JSZip from 'jszip';
import { PopkyConfig, TWEAKS, computeBootMetrics } from '../data/popkyData';

export interface GeneratedRepoFile {
  path: string;
  label: string;
  language: 'yaml' | 'bash' | 'ini' | 'markdown' | 'conf';
  content: string;
}

export function buildKernelCmdline(config: PopkyConfig): string {
  const params = ['quiet', 'loglevel=3', 'rd.udev.log_level=3'];
  if (config.enabledTweaks.preempt_full) params.push('preempt=full');
  if (config.enabledTweaks.split_lock_off) params.push('split_lock_detect=off');
  if (config.enabledTweaks.mitigations_off) params.push('mitigations=off');
  if (config.enabledTweaks.thp_madvise) params.push('transparent_hugepage=madvise');
  if (config.enabledTweaks.pcie_aspm_perf) params.push('pcie_aspm.policy=performance');
  if (config.enabledTweaks.usb_autosuspend_off) params.push('usbcore.autosuspend=-1');
  if (config.enabledTweaks.nowatchdog) params.push('nowatchdog', 'nmi_watchdog=0');
  if (config.enabledTweaks.nvidia_modeset && config.gpuProfile !== 'amd') {
    params.push('nvidia-drm.modeset=1', 'nvidia-drm.fbdev=1');
  }
  if (config.enabledTweaks.amd_ppfeaturemask && config.gpuProfile !== 'nvidia') {
    params.push('amdgpu.ppfeaturemask=0xffffffff');
  }
  return params.join(' ');
}

export function buildSysctlConf(config: PopkyConfig): string {
  const lines = [
    '# PopkyOS — /etc/sysctl.d/99-popky-gaming.conf',
    `# Profile: ${config.gpuProfile.toUpperCase()} | Kernel: linux-popky (${config.scheduler}, ${config.tickRate}, ${config.kernelArch})`,
    '',
  ];

  if (config.enabledTweaks.max_map_count) {
    lines.push('# Steam / Proton / Unreal Engine memory map limit');
    lines.push('vm.max_map_count = 2147483642');
  }
  if (config.enabledTweaks.swappiness_zram) {
    lines.push('vm.swappiness = 10');
    lines.push('vm.page-cluster = 0');
  }
  if (config.enabledTweaks.dirty_bytes) {
    lines.push('vm.dirty_bytes = 268435456');
    lines.push('vm.dirty_background_bytes = 67108864');
  }
  if (config.enabledTweaks.tcp_bbr) {
    lines.push('');
    lines.push('# Low-latency networking');
    lines.push('net.core.default_qdisc = fq_codel');
    lines.push('net.ipv4.tcp_congestion_control = bbr');
    lines.push('net.ipv4.tcp_fastopen = 3');
  }
  if (config.enabledTweaks.net_buffers) {
    lines.push('net.core.rmem_max = 16777216');
    lines.push('net.core.wmem_max = 16777216');
    lines.push('net.ipv4.tcp_rmem = 4096 87380 16777216');
    lines.push('net.ipv4.tcp_wmem = 4096 65536 16777216');
  }
  lines.push('');
  lines.push('# Reduce scheduler migration overhead during sustained frame loops');
  lines.push('kernel.sched_autogroup_enabled = 0');
  lines.push('kernel.nmi_watchdog = 0');
  return lines.join('\n');
}

export function buildGamemodeIni(config: PopkyConfig): string {
  const lines = [
    '# PopkyOS — /etc/gamemode.ini',
    `# Automatic Game Mode: ${config.autoGameMode ? 'Enabled' : 'Manual'}`,
    '',
    '[general]',
    'renice=10',
    'softrealtime=auto',
    'ioprio=0',
    'inhibit_screensaver=1',
    'disable_splitlock=1',
    '',
    '[cpu]',
    'park_cores=no',
    'pin_cores=yes',
    '',
    '[gpu]',
    'apply_gpu_optimisations=accept-responsibility',
    'gpu_device=0',
    'amd_performance_level=high',
    'nv_powermizer_mode=1',
    '',
    '[custom]',
    'start=/usr/local/bin/popky-gamemode-hook enter',
    'end=/usr/local/bin/popky-gamemode-hook exit',
  ];
  return lines.join('\n');
}

export function buildPackagesList(config: PopkyConfig): string {
  const packages = [
    '# PopkyOS base system (zero bloat, zero telemetry)',
    'base',
    'linux-popky',
    'linux-popky-headers',
    'linux-firmware',
    'systemd-boot-pacman-hook',
    'zram-generator',
    config.filesystem === 'btrfs' ? 'btrfs-progs' : 'e2fsprogs',
    'networkmanager',
    'pipewire',
    'pipewire-pulse',
    'pipewire-alsa',
    'wireplumber',
    'gamescope',
    'gamemode',
    'lib32-gamemode',
    'mangohud',
    'lib32-mangohud',
    'wayland',
    'xorg-xwayland',
    'popky-shell',
    'popky-store',
    'popky-installer',
    'flatpak',
    'appimagelauncher',
    '',
    '# Pre-configured gaming & sole third-party browser',
    'steam',
    'ungoogled-chromium-bin',
  ];

  if (config.gpuProfile === 'dual' || config.gpuProfile === 'nvidia') {
    packages.push(
      '',
      '# NVIDIA stack',
      'nvidia-open-dkms',
      'nvidia-utils',
      'lib32-nvidia-utils',
      'nvidia-settings',
      'libva-nvidia-driver'
    );
  }
  if (config.gpuProfile === 'dual' || config.gpuProfile === 'amd') {
    packages.push(
      '',
      '# AMD stack',
      'mesa',
      'lib32-mesa',
      'vulkan-radeon',
      'lib32-vulkan-radeon',
      'libva-mesa-driver',
      'mesa-vdpau'
    );
  }

  return packages.join('\n');
}

export function buildRepoFiles(config: PopkyConfig): GeneratedRepoFile[] {
  const boot = computeBootMetrics(config);
  const cmdline = buildKernelCmdline(config);
  const enabledCount = TWEAKS.filter((t) => config.enabledTweaks[t.id]).length;

  return [
    {
      path: '.github/workflows/build-iso.yml',
      label: 'build-iso.yml',
      language: 'yaml',
      content: `name: Build PopkyOS ISO

on:
  push:
    branches: [ main ]
  workflow_dispatch:
  release:
    types: [ published ]

permissions:
  contents: write

jobs:
  build-popky-iso:
    runs-on: ubuntu-latest
    container:
      image: archlinux:base-devel
      options: --privileged
    steps:
      - name: Checkout PopkyOS repository
        uses: actions/checkout@v4

      - name: Initialize pacman and install archiso
        run: |
          pacman-key --init
          pacman-key --populate archlinux
          pacman -Syu --noconfirm archiso squashfs-tools git lz4

      - name: Build linux-popky kernel (${config.scheduler} / ${config.tickRate})
        run: |
          echo "Target architecture: ${config.kernelArch}"
          echo "Kernel flags: ${cmdline}"
          # Add your linux-popky PKGBUILD repo URL here for signed custom kernel builds

      - name: Assemble PopkyOS live ISO
        run: |
          mkdir -p /tmp/popky-work /tmp/popky-out
          mkarchiso -v -w /tmp/popky-work -o /tmp/popky-out .

      - name: Upload ISO build artifact
        uses: actions/upload-artifact@v4
        with:
          name: popkyos-${config.gpuProfile}-${config.kernelArch}-iso
          path: /tmp/popky-out/*.iso
          retention-days: 14`,
    },
    {
      path: 'profiledef.sh',
      label: 'profiledef.sh',
      language: 'bash',
      content: `#!/usr/bin/env bash
# PopkyOS archiso profile definition

iso_name="popkyos"
iso_label="POPKYOS_$(date --date="@\${SOURCE_DATE_EPOCH:-$(date +%s)}" +%Y%m)"
iso_publisher="PopkyOS Project"
iso_application="PopkyOS Live & Minimalist Installer"
iso_version="$(date --date="@\${SOURCE_DATE_EPOCH:-$(date +%s)}" +%Y.%m.%d)"
install_dir="popky"
buildmodes=('iso')
bootmodes=('uefi-x64.systemd-boot.esp' 'uefi-x64.systemd-boot.eltorito')
arch="x86_64"
pacman_conf="pacman.conf"
airootfs_image_type="squashfs"
airootfs_image_tool_options=('-comp' 'zstd' '-Xcompression-level' '15' '-b' '1M')
file_permissions=(
  ["/etc/shadow"]="0:0:400"
  ["/usr/local/bin/popky-gamemode-hook"]="0:0:755"
  ["/usr/local/bin/popky-store"]="0:0:755"
)`,
    },
    {
      path: 'packages.x86_64',
      label: 'packages.x86_64',
      language: 'conf',
      content: buildPackagesList(config),
    },
    {
      path: 'airootfs/etc/sysctl.d/99-popky-gaming.conf',
      label: '99-popky-gaming.conf',
      language: 'ini',
      content: buildSysctlConf(config),
    },
    {
      path: 'airootfs/etc/gamemode.ini',
      label: 'gamemode.ini',
      language: 'ini',
      content: buildGamemodeIni(config),
    },
    {
      path: 'airootfs/boot/loader/entries/popky.conf',
      label: 'popky.conf',
      language: 'conf',
      content: `title   PopkyOS (linux-popky ${config.scheduler})
linux   /vmlinuz-linux-popky
initrd  /initramfs-linux-popky.img
options root=LABEL=POPKY_ROOT rw ${cmdline}
# Estimated cold boot target: ${boot.total.toFixed(1)}s`,
    },
    {
      path: 'airootfs/etc/mkinitcpio.conf',
      label: 'mkinitcpio.conf',
      language: 'bash',
      content: `# PopkyOS minimal host-only initramfs configuration
MODULES=(${config.gpuProfile !== 'amd' ? 'nvidia nvidia_modeset nvidia_uvm nvidia_drm ' : ''}${config.gpuProfile !== 'nvidia' ? 'amdgpu ' : ''}nvme)
BINARIES=()
FILES=()
HOOKS=(base udev autodetect modconf block filesystems)
COMPRESSION="${config.enabledTweaks.booster_initramfs ? 'lz4' : 'zstd'}"
COMPRESSION_OPTIONS=(${config.enabledTweaks.booster_initramfs ? '-l' : '-T0'})`,
    },
    {
      path: '.github/ISSUE_TEMPLATE/automated-backup-system.md',
      label: 'automated-backup-system.md',
      language: 'markdown',
      content: `---
name: Automated Backup System (Open Roadmap Milestone)
about: Design and integrate the missing automated snapshot & backup service for PopkyOS
labels: enhancement, roadmap, storage
---

## Current Status
PopkyOS ships with a custom kernel, dual NVIDIA/AMD drivers, Automatic Game Mode, Popky Store (AUR / Flatpak / AppImage), Steam, Ungoogled Chromium, and a minimalist installer. **The only missing component is an automated backup system.**

## Proposed Scope
- [ ] Pre-update & scheduled root snapshots when installed on \`btrfs\` (via Snapper or Timeshift)
- [ ] Optional encrypted incremental backup target for \`/home\` (Restic or Borg)
- [ ] Zero background impact while Automatic Game Mode is active
- [ ] One-click rollback entry in \`systemd-boot\`
- [ ] Clean toggle inside the Minimalist Installer and Popky Shell settings

## Acceptance Criteria
1. Adds <= 0.1s to cold boot time.
2. Never triggers I/O writes while a fullscreen game session is detected.
3. Zero telemetry or mandatory cloud vendor lock-in.`,
    },
    {
      path: 'README.md',
      label: 'README.md',
      language: 'markdown',
      content: `# PopkyOS

A zero-bloat, zero-telemetry gaming and performance Linux distribution built for maximum framerates and minimum latency.

## Active Build Configuration
- **Custom Kernel**: \`linux-popky\` (${config.scheduler}, ${config.tickRate}, \`${config.kernelArch}\`)
- **GPU Profile**: \`${config.gpuProfile}\` (Full NVIDIA & AMD driver support)
- **Filesystem**: \`${config.filesystem}\`
- **Active Performance Tweaks**: ${enabledCount} / ${TWEAKS.length}
- **Target Cold Boot**: ${boot.total.toFixed(1)}s
- **Automatic Game Mode**: ${config.autoGameMode ? 'Enabled by default' : 'Manual'}
- **Preinstalled Apps**: Steam (pre-configured) + Ungoogled Chromium (no other third-party bloat)
- **Package Store**: Popky Store (AUR, Flatpak, AppImage)

## Known Missing Feature
- **Automated Backup System**: Tracked in \`.github/ISSUE_TEMPLATE/automated-backup-system.md\`.

## Compiling via GitHub Actions
Push this repository to GitHub and trigger the **Build PopkyOS ISO** workflow under the Actions tab to compile and upload a bootable ISO artifact automatically.`,
    },
  ];
}

export async function downloadRepoZip(config: PopkyConfig): Promise<void> {
  const zip = new JSZip();
  const files = buildRepoFiles(config);
  for (const file of files) {
    zip.file(file.path, file.content);
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `popkyos-${config.gpuProfile}-${config.kernelArch}-repo.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
