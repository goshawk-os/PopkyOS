#!/usr/bin/env bash
# PopkyOS archiso profile definition

iso_name="popkyos"
iso_label="POPKYOS_$(date --date="@${SOURCE_DATE_EPOCH:-$(date +%s)}" +%Y%m)"
iso_publisher="PopkyOS Project"
iso_application="PopkyOS Live & Minimalist Installer"
iso_version="$(date --date="@${SOURCE_DATE_EPOCH:-$(date +%s)}" +%Y.%m.%d)"
install_dir="popky"
buildmodes=('iso')
bootmodes=('bios.syslinux.mbr' 'bios.syslinux.eltorito' 'uefi-ia32.systemd-boot.esp' 'uefi-x64.systemd-boot.esp' 'uefi-ia32.systemd-boot.eltorito' 'uefi-x64.systemd-boot.eltorito')
arch="x86_64"
pacman_conf="pacman.conf"
airootfs_image_type="squashfs"
airootfs_image_tool_options=('-comp' 'zstd' '-Xcompression-level' '19' '-b' '1M')
file_permissions=(
  ["/etc/shadow"]="0:0:400"
  ["/root"]="0:0:750"
  ["/usr/local/bin/popky-gamemode-hook"]="0:0:755"
  ["/usr/local/bin/popky-store"]="0:0:755"
  ["/usr/local/bin/popky-installer"]="0:0:755"
  ["/etc/skel/.config/openbox/autostart"]="0:0:755"
)
