/** package marks: written in Rust, or built from the xcyOS overlay */
export type ShipTag = "rs" | "ov";
export const SHIP_TAG: Record<ShipTag, string> = { rs: "RUST", ov: "OVERLAY" };
const R: ShipTag = "rs", O: ShipTag = "ov";

/** the niri package set of the ISO (xcyos-mklive/packages.niri.txt), grouped: [group, [[package, tag?]]] */
export const SHIPS: readonly (readonly [string, readonly (readonly [string, ShipTag?])[]])[] = [
  ["compositor session", [["niri", O], ["xwayland-satellite"], ["hyprlock", O], ["ironbar"], ["walker", O]]],
  ["seat & session", [["seatd"], ["elogind"], ["dbus"], ["polkit"], ["turnstile"]]],
  ["desktop shell", [["quickshell"], ["qt6-declarative"], ["qt6-wayland"], ["qt6-svg"], ["cage"]]],
  ["session companions", [["fuzzel"], ["alacritty", R], ["swayidle"], ["swaybg"], ["dunst"], ["grim"], ["slurp"], ["wl-clipboard"], ["cliphist"], ["wlsunset"], ["polkit-gnome"], ["brightnessctl"], ["playerctl"]]],
  ["audio", [["pipewire"], ["wireplumber"], ["alsa-pipewire"], ["pulseaudio-utils"], ["rtkit"], ["libspa-bluetooth"], ["sof-firmware"], ["alsa-firmware"], ["alsa-ucm-conf"]]],
  ["portals", [["xdg-desktop-portal"], ["xdg-desktop-portal-gtk"], ["xdg-desktop-portal-gnome"]]],
  ["gpu · xcy gpu picks per machine", [["void-repo-nonfree"], ["mesa-dri"], ["vulkan-loader"], ["mesa-vulkan-radeon"], ["mesa-vulkan-intel"], ["mesa-vulkan-nouveau"], ["mesa-vaapi"], ["intel-video-accel"], ["clang"], ["lld"], ["llvm"], ["nvidia"], ["nvidia-vaapi-driver"], ["xcyos-kernel-headers", O]]],
  ["default apps", [["foot"], ["mousepad"], ["imv"], ["zathura"], ["zathura-pdf-mupdf"], ["mpv"], ["xarchiver"], ["btop"], ["pwvucontrol", R], ["tumbler"], ["ffmpegthumbnailer"]]],
  ["theme & fonts", [["qt6ct"], ["adwaita-icon-theme"], ["papirus-icon-theme"], ["gsettings-desktop-schemas"], ["dconf"], ["dejavu-fonts-ttf"], ["terminus-font"], ["noto-fonts-ttf"], ["noto-fonts-cjk"], ["noto-fonts-emoji"]]],
  ["capture & help", [["wf-recorder"], ["tesseract-ocr"], ["tesseract-ocr-eng"], ["zbar"], ["libnotify"]]],
  ["network & bluetooth", [["NetworkManager"], ["iwd"], ["wireless-regdb"], ["bluez"], ["chrony"]]],
  ["security", [["nftables"], ["usbguard"], ["unbound"], ["apparmor"], ["runit-void-apparmor"], ["gnome-keyring"]]],
  ["system services", [["socklog-void"], ["earlyoom"], ["power-profiles-daemon"], ["upower"], ["udisks2"], ["fwupd"], ["ddcutil"], ["plymouth"]]],
  ["files & media", [["gvfs"], ["gvfs-mtp"], ["gvfs-smb"], ["gvfs-afc"], ["ffmpeg"], ["gst-plugins-good1"], ["gst-plugins-bad1"], ["gst-libav"], ["xdg-user-dirs"], ["xdg-user-dirs-gtk"], ["xdg-utils"]]],
  ["gaming", [["gamemode"], ["MangoHud"], ["steam-udev-rules"]]],
  ["accessibility", [["espeakup"], ["brltty"]]],
  ["vm guests", [["qemu-ga"], ["spice-vdagent"], ["virtualbox-ose-guest"], ["open-vm-tools"]]],
  ["installer tools", [["gptfdisk"], ["ntfs-3g"], ["parted"], ["cryptsetup"]]],
  ["xcyOS", [["xcy", O], ["xcyos-base-system", O], ["xcyos-kernel", O], ["xcyos-defaults", O]]],
];

export const shipCount = SHIPS.reduce((a, g) => a + g[1].length, 0);
