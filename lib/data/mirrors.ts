/* Void's own mirror list (https://xmirror.voidlinux.org/, read 2026-12-22). Tier 1 is run by the Void
   project; tier 2 mirrors are run by others and carry no promise about how fresh they are.
   [id, base URL, place, region, tier, note] */
export type Region = "world" | "europe" | "americas" | "asia" | "oceania";
export type Mirror = readonly [id: string, url: string, place: string, region: Region, tier: 1 | 2, note?: string];

export const MIRRORS: readonly Mirror[] = [
  ["default", "https://repo-default.voidlinux.org", "Void's default", "world", 1, "what a fresh install uses"],
  ["fastly", "https://repo-fastly.voidlinux.org", "Fastly CDN", "world", 1, "an edge near you"],
  ["fi", "https://repo-fi.voidlinux.org", "Helsinki, Finland", "europe", 1],
  ["de", "https://repo-de.voidlinux.org", "Frankfurt, Germany", "europe", 1],
  ["summithq", "https://mirrors.summithq.com/voidlinux", "Chicago, USA", "americas", 1],
  ["cicku", "https://mirrors.cicku.me/voidlinux", "Cloudflare CDN", "world", 2],
  ["mirror-services", "https://voidlinux.mirror-services.net/voidlinux", "Belgium", "europe", 2],
  ["dotsrc", "https://mirrors.dotsrc.org/voidlinux", "Denmark", "europe", 2],
  ["xemacs", "http://ftp.dk.xemacs.org/voidlinux", "Denmark", "europe", 2, "http only"],
  ["lynnfra", "https://void.mirror.lynnfra.net", "Nuremberg, Germany", "europe", 2],
  ["uoc", "https://ftp.cc.uoc.gr/mirrors/linux/voidlinux", "Greece", "europe", 2],
  ["garr", "https://voidlinux.mirror.garr.it", "Italy", "europe", 2],
  ["sakamoto", "https://void.sakamoto.pl", "Warsaw, Poland", "europe", 2],
  ["debian-ru", "http://ftp.debian.ru/mirrors/voidlinux", "Russia", "europe", 2, "http only"],
  ["yandex", "https://mirror.yandex.ru/mirrors/voidlinux", "Russia", "europe", 2],
  ["lysator", "https://ftp.lysator.liu.se/pub/voidlinux", "Sweden", "europe", 2],
  ["accum", "https://mirror.accum.se/mirror/voidlinux", "Sweden", "europe", 2],
  ["puzzle", "https://mirror.puzzle.ch/voidlinux", "Bern, Switzerland", "europe", 2],
  ["vofr", "https://mirror.vofr.net/voidlinux", "Virginia, USA", "americas", 2],
  ["mtu", "https://mirrors.lug.mtu.edu/voidlinux", "Michigan, USA", "americas", 2],
  ["tuxmirrors", "https://void.tuxmirrors.xyz", "Montreal, Canada", "americas", 2],
  ["voidbr", "https://void.voidbr.org/voidlinux", "Brazil", "americas", 2],
  ["void-com-br", "https://void.voidlinux.com.br/voidlinux", "Cacoal, Brazil", "americas", 2],
  ["linux-ec", "https://mirror.linux.ec/voidlinux", "Quito, Ecuador", "americas", 2],
  ["nju", "https://mirror.nju.edu.cn/voidlinux", "Nanjing, China", "asia", 2],
  ["bfsu", "https://mirrors.bfsu.edu.cn/voidlinux", "Beijing, China", "asia", 2],
  ["tuna", "https://mirrors.tuna.tsinghua.edu.cn/voidlinux", "Beijing, China", "asia", 2],
  ["mmdbalkhi", "https://mirror.mmdbalkhi.ir/void", "Tehran, Iran", "asia", 2],
  ["kubarcloud", "https://mirrors.kubarcloud.net/voidlinux", "Tehran, Iran", "asia", 2],
  ["jing", "https://repo.jing.rocks/voidlinux", "Tokyo, Japan", "asia", 2],
  ["freedif", "https://mirror.freedif.org/voidlinux", "Singapore", "asia", 2],
  ["heigou", "https://mirror.heigou.pe.kr/voidlinux", "South Korea", "asia", 2],
  ["meowsmp", "https://mirror.meowsmp.net/voidlinux", "Hanoi, Vietnam", "asia", 2],
  ["aarnet", "https://mirror.aarnet.edu.au/pub/voidlinux", "Canberra, Australia", "oceania", 2],
];

/** the index every mirror carries: glibc x86_64, the one xcyOS uses */
export const PROBE = "/current/x86_64-repodata";

/** longitude and latitude of the place a mirror names (a country's own middle where it names only that) */
export const AT: Readonly<Record<string, readonly [number, number]>> = {
  fi: [24.9, 60.2], de: [8.7, 50.1], summithq: [-87.6, 41.9], "mirror-services": [4.5, 50.6], dotsrc: [9.9, 57], xemacs: [12.6, 55.7],
  lynnfra: [11.1, 49.4], uoc: [25.1, 35.3], garr: [12.5, 41.9], sakamoto: [21, 52.2], "debian-ru": [30.3, 59.9], yandex: [37.6, 55.7],
  lysator: [15.6, 58.4], accum: [20.3, 63.8], puzzle: [7.4, 46.9], vofr: [-78, 38], mtu: [-88.6, 47.1], tuxmirrors: [-73.6, 45.5],
  voidbr: [-46.6, -23.5], "void-com-br": [-61.4, -11.4], "linux-ec": [-78.5, -0.2], nju: [118.8, 32.1], bfsu: [116.3, 39.9], tuna: [117.4, 41.2],
  mmdbalkhi: [51.4, 35.7], kubarcloud: [53.4, 34], jing: [139.7, 35.7], freedif: [103.8, 1.4], heigou: [127, 37.5], meowsmp: [105.8, 21], aarnet: [149.1, -35.3],
};
