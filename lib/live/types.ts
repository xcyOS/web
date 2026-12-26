export interface Pkg { name: string; ver: string; size: number; installed: number; sha256: string; desc: string; license: string; src: string; deps: string[]; cmds: string[]; file: string }
export interface Channel { channel: string; commit: string; date: string; sha256: string; packages: Pkg[]; sources: { file: string; shown: string; size: number }[] }
/** testing is null until the first publish; the built reading always has one, the last build's */
export interface Live { at: string; fresh?: boolean; commits: { sha: string; date: string; subject: string }[]; testing: Channel | null; stable: Channel | null; ledger: { channels: string[]; releases: { tag: string; date?: string }[] } }
export type Built = Live & { testing: Channel };
export interface MirrorStatus { at: string; from: string; probes: { id: string; ok: boolean; ms: number; code: number; modified: string }[] }
/** what the site was built with about stable and the ledger: the sums, not the files */
export interface Later { stable: { n: number; size: string; date: string } | null; releases: Live["ledger"]["releases"] }
