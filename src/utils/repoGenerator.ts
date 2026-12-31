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
    `# Profile: ${config.gpuProfile.toUpperCase()} | Kernel target: ${config.scheduler}, ${config.tickRate}, ${config.kernelArch}`,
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
    '# Real Arch Linux + multilib packages so mkarchiso compiles cleanly out of the box',
    '# (Replace linux-zen with linux-popky once your custom kernel repo is hosted)',
    'linux-zen',
    'linux-zen-headers',
    'linux-firmware',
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
    'flatpak',
    'fuse2',
    'git',
    'base-devel',
    '',
    '# Pre-configured gaming storefront (Ungoogled Chromium added via AUR/Chaotic-AUR post-boot)',
    'steam',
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
      'libva-mesa-driver'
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
          pacman -Syu --noconfirm archiso squashfs-tools lz4 git

      - name: Assemble PopkyOS archiso profile from Arch releng
        run: |
          rm -rf /tmp/popky-profile /tmp/popky-work /tmp/popky-out
          mkdir -p /tmp/popky-profile /tmp/popky-work /tmp/popky-out
          cp -r /usr/share/archiso/configs/releng/* /tmp/popky-profile/

          # Locate profile root in case ZIP contents were pushed inside a subfolder
          FOUND_PKG="$(find . -maxdepth 3 -name 'packages.x86_64' -print -quit)"
          if [ -n "$FOUND_PKG" ]; then
            SRC_DIR="$(dirname "$FOUND_PKG")"
          else
            SRC_DIR="."
          fi
          echo "Using PopkyOS files from: $SRC_DIR"

          # Enable multilib for Steam and lib32 GPU drivers
          if [ -f "$SRC_DIR/pacman.conf" ]; then
            cp "$SRC_DIR/pacman.conf" /tmp/popky-profile/pacman.conf
          elif ! grep -q '^\\[multilib\\]' /tmp/popky-profile/pacman.conf; then
            printf '\\n[multilib]\\nInclude = /etc/pacman.d/mirrorlist\\n' >> /tmp/popky-profile/pacman.conf
          fi

          # Append PopkyOS gaming & driver packages (filtering comments/blanks and duplicates)
          if [ -f "$SRC_DIR/packages.x86_64" ]; then
            grep -vE '^\\s*(#|$)' "$SRC_DIR/packages.x86_64" >> /tmp/popky-profile/packages.x86_64
          fi

          # Remove default stock kernel so PopkyOS ships linux-zen (or linux-popky)
          sed -i '/^linux$/d' /tmp/popky-profile/packages.x86_64
          awk '!seen[$0]++' /tmp/popky-profile/packages.x86_64 > /tmp/popky-profile/packages.x86_64.tmp
          mv /tmp/popky-profile/packages.x86_64.tmp /tmp/popky-profile/packages.x86_64

          # Overlay PopkyOS sysctl, gamemode, scripts, and branding
          if [ -d "$SRC_DIR/airootfs" ]; then
            cp -rf "$SRC_DIR/airootfs/"* /tmp/popky-profile/airootfs/
          fi
          if [ -f "$SRC_DIR/profiledef.sh" ]; then
            cp "$SRC_DIR/profiledef.sh" /tmp/popky-profile/profiledef.sh
          fi

          # Inject PopkyOS kernel parameters into systemd-boot entries
          for entry in /tmp/popky-profile/efiboot/loader/entries/*.conf; do
            [ -f "$entry" ] || continue
            sed -i 's/vmlinuz-linux/vmlinuz-linux-zen/g; s/initramfs-linux/initramfs-linux-zen/g' "$entry"
            sed -i "s|^options .*|& ${cmdline}|" "$entry"
          done

      - name: Compile bootable PopkyOS ISO
        run: |
          mkarchiso -v -w /tmp/popky-work -o /tmp/popky-out /tmp/popky-profile
          cd /tmp/popky-out && sha256sum *.iso > SHA256SUMS.txt
          ls -lh /tmp/popky-out

      - name: Upload PopkyOS ISO artifact
        uses: actions/upload-artifact@v4
        with:
          name: popkyos-${config.gpuProfile}-${config.kernelArch}-iso
          path: |
            /tmp/popky-out/*.iso
            /tmp/popky-out/SHA256SUMS.txt
          retention-days: 14

      - name: Publish PopkyOS ISO to GitHub Releases
        uses: softprops/action-gh-release@v2
        with:
          tag_name: latest
          name: PopkyOS Latest Build
          files: |
            /tmp/popky-out/*.iso
            /tmp/popky-out/SHA256SUMS.txt
          make_latest: "true"`,
    },
    {
      path: 'pacman.conf',
      label: 'pacman.conf',
      language: 'ini',
      content: `[options]
HoldPkg     = pacman glibc
Architecture = auto
Color
ParallelDownloads = 8
CheckSpace
SigLevel    = Required DatabaseOptional
LocalFileSigLevel = Optional

[core]
Include = /etc/pacman.d/mirrorlist

[extra]
Include = /etc/pacman.d/mirrorlist

[multilib]
Include = /etc/pacman.d/mirrorlist`,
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
bootmodes=('bios.syslinux.mbr' 'bios.syslinux.eltorito' 'uefi-ia32.systemd-boot.esp' 'uefi-x64.systemd-boot.esp' 'uefi-ia32.systemd-boot.eltorito' 'uefi-x64.systemd-boot.eltorito')
arch="x86_64"
pacman_conf="pacman.conf"
airootfs_image_type="squashfs"
airootfs_image_tool_options=('-comp' 'zstd' '-Xcompression-level' '15' '-b' '1M')
file_permissions=(
  ["/etc/shadow"]="0:0:400"
  ["/root"]="0:0:750"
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
      path: 'airootfs/usr/local/bin/popky-gamemode-hook',
      label: 'popky-gamemode-hook',
      language: 'bash',
      content: `#!/usr/bin/env bash
# PopkyOS Automatic Game Mode enter/exit hook

ACTION="\${1:-enter}"

if [ "$ACTION" = "enter" ]; then
  echo "PopkyOS Game Mode: active"
  for gov in /sys/devices/system/cpu/cpu*/cpufreq/scaling_governor; do
    [ -w "$gov" ] && echo performance > "$gov" 2>/dev/null || true
  done
  command -v pw-metadata >/dev/null 2>&1 && pw-metadata -n settings 0 clock.force-quantum 128 || true
else
  echo "PopkyOS Game Mode: standby"
  for gov in /sys/devices/system/cpu/cpu*/cpufreq/scaling_governor; do
    [ -w "$gov" ] && echo schedutil > "$gov" 2>/dev/null || true
  done
  command -v pw-metadata >/dev/null 2>&1 && pw-metadata -n settings 0 clock.force-quantum 0 || true
fi`,
    },
    {
      path: 'airootfs/usr/local/bin/popky-store',
      label: 'popky-store',
      language: 'bash',
      content: `#!/usr/bin/env bash
# PopkyOS unified package helper (AUR / Flatpak / AppImage)

cmd="\${1:-help}"
pkg="\${2:-}"

case "$cmd" in
  aur)
    command -v yay >/dev/null 2>&1 && exec yay -S "$pkg"
    echo "Install yay first to build AUR packages like ungoogled-chromium-bin."
    ;;
  flatpak)
    exec flatpak install -y flathub "$pkg"
    ;;
  appimage)
    mkdir -p "$HOME/Applications"
    chmod +x "$pkg" && mv "$pkg" "$HOME/Applications/"
    echo "Installed AppImage to $HOME/Applications/"
    ;;
  *)
    echo "Usage: popky-store {aur|flatpak|appimage} <package-or-file>"
    ;;
esac`,
    },
    {
      path: 'airootfs/etc/popky-mkinitcpio.conf.sample',
      label: 'popky-mkinitcpio.conf.sample',
      language: 'bash',
      content: `# Reference initramfs tuning for installed PopkyOS systems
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
PopkyOS includes tuned kernel flags, dual NVIDIA/AMD drivers, Automatic Game Mode, Popky Store helper (AUR / Flatpak / AppImage), Steam, and automated GitHub ISO compiling. **The only missing component is an automated backup system.**

## Proposed Scope
- [ ] Pre-update & scheduled root snapshots when installed on \`btrfs\` (via Snapper or Timeshift)
- [ ] Optional encrypted incremental backup target for \`/home\` (Restic or Borg)
- [ ] Zero background impact while Automatic Game Mode is active
- [ ] One-click rollback entry in \`systemd-boot\`
- [ ] Clean toggle inside the Minimalist Installer and Popky Shell settings`,
    },
    {
      path: 'README.md',
      label: 'README.md',
      language: 'markdown',
      content: `# PopkyOS

A zero-bloat, zero-telemetry gaming and performance Linux distribution built for maximum framerates and minimum latency.

## Active Build Configuration
- **Target Kernel Profile**: ${config.scheduler}, ${config.tickRate}, \`${config.kernelArch}\` (uses Arch \`linux-zen\` out of the box so GitHub Actions builds cleanly; swap in \`linux-popky\` once your custom PKGBUILD repo is hosted)
- **GPU Profile**: \`${config.gpuProfile}\`
- **Filesystem**: \`${config.filesystem}\`
- **Active Performance Tweaks**: ${enabledCount} / ${TWEAKS.length}
- **Target Cold Boot**: ${boot.total.toFixed(1)}s
- **Automatic Game Mode**: ${config.autoGameMode ? 'Enabled by default' : 'Manual'}

## How to Build the ISO on GitHub
1. Extract this ZIP and push its contents to the **root** of your GitHub repository on the \`main\` branch (make sure \`.github/workflows/build-iso.yml\` is in the repo root).
2. Open your repository on GitHub and click the **Actions** tab.
3. Click **Build PopkyOS ISO** in the left sidebar.
4. Click **Run workflow** (or push a commit to \`main\`) to start compiling.
5. Wait ~10–15 minutes for the green checkmark, open the completed run, and download **\`popkyos-${config.gpuProfile}-${config.kernelArch}-iso\`** under **Artifacts**.
6. Unzip the artifact to get your bootable \`.iso\` file and flash it to a USB drive with Ventoy, Rufus, or balenaEtcher.

## Known Missing Feature
- **Automated Backup System**: Tracked in \`.github/ISSUE_TEMPLATE/automated-backup-system.md\`.`,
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
