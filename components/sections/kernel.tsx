import { Fx } from "../fx";
import { UP } from "@/lib/links";
import { blob, tree } from "@/lib/tree";

// Every statement in this section is taken from the public tree: docs/xcyos/KERNEL.md, and the
// linux-xcyos template, xcyos-tweaks.cfg, patchsets.list and upstream.env in system/srcpkgs.
// When the kernel moves, those are the files to read again.

const K = "system/srcpkgs/linux-xcyos";

/** the symbols the template asserts after olddefconfig (also shown in the tuning section) */
export const KERNEL_GATE = ["SCHED_BORE", "LTO_CLANG_THIN", "NO_HZ_IDLE", "HZ_1000", "PREEMPT", "LRU_GEN", "ZRAM_BACKEND_ZSTD", "TCP_CONG_BBR", "NTSYNC", "AMD_3D_VCACHE", "IKCONFIG_PROC", "DEBUG_INFO_BTF", "SCHED_CLASS_EXT", "CGROUP_DMEM", "RCU_LAZY", "SCHED_MC_PRIO", "INTEL_HFI_THERMAL", "X86_AMD_PSTATE", "X86_INTEL_PSTATE", "ZRAM_BACKEND_LZ4", "SYNC_FILE", "DMABUF_HEAPS", "DMABUF_HEAPS_SYSTEM", "X86_FRED", "SCHED_AUTOGROUP", "CPU_FREQ_DEFAULT_GOV_SCHEDUTIL", "MODULE_SIG", "MODULE_SIG_SHA512", "INIT_ON_ALLOC_DEFAULT_ON", "BPF_LSM", "SLAB_FREELIST_HARDENED", "SLAB_FREELIST_RANDOM", "HARDENED_USERCOPY", "FORTIFY_SOURCE", "SECURITY_LOCKDOWN_LSM", "SECURITY_LOCKDOWN_LSM_EARLY"] as const;
/** the debug self-checks the template refuses to ship */
export const KERNEL_OFF = ["DEBUG_PREEMPT", "DEBUG_LIST", "DEBUG_VIRTUAL", "DEBUG_SG", "DEBUG_NOTIFIERS", "VIRT_CPU_ACCOUNTING_GEN"] as const;

/** what linux-xcyos is made of, its two builds, its schedulers and what was left out */
export function KernelCards() {
  return (
    <>
      <div className="tune" style={{ marginTop: 14 }}>
        <div className="card tn tn-w fx rv" id="layers"><Fx />
          <div className="tn-h"><span className="mon-sig">LAYERS {"//"} WHAT IT IS MADE OF</span><span className="k">each layer has one place where it is decided</span></div>
          <div className="tn-cols">
            <dl className="tel">
              <dt>linux + cachyos base</dt><dd>stable 7.3.10 as the pre-patched, GPG-signed tarball <a className="ul" href={`${UP.cachyLinux}/releases/tag/cachyos-7.3.10-1`}>cachyos-7.3.10-1</a>: ADIOS, AMD P-state fixes, the CPU menu, -O3</dd>
              <dt>bore · dkms-clang</dt><dd>from <a className="ul" href={UP.cachyPatches}>CachyOS/kernel-patches</a> at a pinned commit · if either fails to apply, the sync stops</dd>
              <dt>reviewed patches</dt><dd><a className="ul" href={blob(`${K}/files/patchsets.list`)}>patchsets.list</a> · pinned to a commit, a SHA-256 per patch · one that fails to apply is left out</dd>
              <dt>seed config</dt><dd>Void&apos;s linux7.3 dotconfig, pinned by its SHA-256: a changed one is reviewed first</dd>
            </dl>
            <dl className="tel">
              <dt>policy</dt><dd><a className="ul" href={blob(`${K}/files/xcyos-tweaks.cfg`)}>xcyos-tweaks.cfg</a> · every group has its reason written beside it</dd>
              <dt>build gate</dt><dd>{KERNEL_GATE.length} symbols asserted after olddefconfig, {KERNEL_OFF.length} debug checks refused, every line of the policy checked, every module signed · one wrong fails the build</dd>
              <dt>lock</dt><dd><a className="ul" href={blob(`${K}/files/upstream.env`)}>upstream.env</a> · tag, tarball and patches with their SHA-256 · <code>--locked</code> refuses any other bytes</dd>
              <dt>autofdo</dt><dd>the recipe takes a profile · none has been recorded on real hardware yet</dd>
            </dl>
          </div>
          <div className="eco-links"><a className="btn" href={tree(K)}>the template</a><a className="btn" href={blob(`${K}/template`)}>template source</a><a className="btn" href={tree(`${K}/files/patches`)}>staged patches</a></div>
        </div>

        <div className="card tn fx rv" id="flavors"><Fx />
          <div className="tn-h"><span className="mon-sig">FLAVORS {"//"} ONE TEMPLATE</span><span className="k">oxcy flavor new NAME</span></div>
          <dl className="tel">
            <dt><a className="ul" href={tree(K)}>linux-xcyos</a></dt><dd>x86-64 baseline, <span className="nb">-O3</span> · boots on any x86-64 · the build fails if native codegen leaks in</dd>
            <dt><a className="ul" href={tree("system/srcpkgs/linux-xcyos-zen")}>linux-xcyos-zen</a></dt><dd><span className="nb">-march=znver4</span> <span className="nb">-mtune=znver5</span> · Ryzen 7000/9000, EPYC 9004/9005</dd>
          </dl>
          <p className="desc">The installer reads the CPU&apos;s flags, never its model name: with every Zen 4 flag it adds the Zen kernel as the default entry and keeps the portable one as the fallback. <code>oxcy install --kernel auto|zen|generic</code> overrides it.</p>
          <p className="hint">flavors are generated from the base template and share its patches and lock</p>
        </div>

        <div className="card tn fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">SCHEDULERS {"//"} BORE · SCHED_EXT</span><span className="k">oxcy-tuning</span></div>
          <p className="desc">BORE schedules by default. The kernel also carries sched_ext and the BTF it needs, so a BPF scheduler from Void&apos;s <code>scx</code> package can take over while it runs and hand back to BORE when it stops.</p>
          <dl className="tel cl">
            <dt>sudo oxcy scx on</dt><dd>scx_lavd, at every boot</dd>
            <dt>sudo oxcy scx on bpfland gaming</dt><dd>another scheduler and mode</dd>
            <dt>oxcy scx</dt><dd>who is scheduling</dd>
            <dt>sudo oxcy scx off</dt><dd>BORE again</dd>
          </dl>
          <p className="hint">notes: <a className="ul" href={blob("system/srcpkgs/oxcy-tuning/files/README.md")}>oxcy-tuning/files/README.md</a></p>
        </div>

        <div className="card tn tn-w fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">LEFT OUT {"//"} AND WHY</span><span className="k">decisions the other way</span></div>
          <div className="tn-cols">
            <dl className="tel">
              <dt>NO_HZ_FULL · THP always</dt><dd>stutter on a desktop</dd>
              <dt>debug self-checks</dt><dd>{KERNEL_OFF.join(" · ")} cost every machine: the build fails if one comes back</dd>
              <dt>localmodconfig</dt><dd>right for one machine, wrong for a distribution</dd>
            </dl>
            <dl className="tel">
              <dt>mitigations=off</dt><dd>not a default, like tsc=reliable and the ASPM performance policy</dd>
              <dt>PDS · BMQ</dt><dd>they replace the scheduler core that BORE and sched_ext build on</dd>
              <dt>kCFI</dt><dd>off: it costs on every indirect call</dd>
            </dl>
          </div>
        </div>
      </div>
    </>
  );
}
