import { AsciiArt } from "../ascii-art";
import { Fx, SectionHead } from "../chrome";

// Every statement in this section is taken from the public repositories: docs/KERNEL.md in
// xcyOS/infra, and the xcyos-kernel template, xcyos-tweaks.cfg, patchsets.list and upstream.env
// in xcyOS/pkgs. When the kernel moves, those are the files to read again.

/** the symbols the template asserts after olddefconfig (also shown in the tuning section) */
export const KERNEL_GATE = ["SCHED_BORE", "LTO_CLANG_THIN", "NO_HZ_IDLE", "HZ_1000", "PREEMPT", "LRU_GEN", "ZRAM_BACKEND_ZSTD", "TCP_CONG_BBR", "NTSYNC", "AMD_3D_VCACHE", "IKCONFIG_PROC", "DEBUG_INFO_BTF", "SCHED_CLASS_EXT", "CGROUP_DMEM", "RCU_LAZY"] as const;

/** 06 / kernel: what xcyos-kernel is made of and how it is kept */
export function Kernel() {
  return (
    <>
      <SectionHead id="kernel" n="06">kernel</SectionHead>
      <div className="tune cv">
        <div className="card tn tn-w asc-card fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">XCYOS-KERNEL {"//"} 7.3.8_2</span><span className="k">on cachyos-7.3.8-1 · lab build</span></div>
          <div className="asc-row">
            <AsciiArt art="kernel" label="The xcyos-kernel package drawn as a chip: seven build layers from Linux 7.3.8 stable up to Clang ThinLTO, sixteen cores, and the scheduler, tick, memory and I/O settings." />
            <div>
              <p className="desc">The CachyOS kernel tree, built for Void with Void&apos;s own <code>xbps-src</code>, so DKMS, dracut and <code>vkpurge</code> work as with any Void kernel. Nobody edits a version by hand: one command resolves the release, applies every patch to the exact tarball that will be built, and only then writes what the build reads.</p>
              <dl className="tel">
                <dt>scheduler</dt><dd>BORE by default · sched_ext on request</dd>
                <dt>tick</dt><dd>1000 Hz · stops on idle CPUs</dd>
                <dt>preemption</dt><dd>full (CONFIG_PREEMPT)</dd>
                <dt>compiler</dt><dd>Clang · ThinLTO · <span className="nb">-O3</span></dd>
                <dt>flavors</dt><dd>portable · <span className="nb">x86-64-v3</span> · znver5</dd>
                <dt>proven</dt><dd>in the VirtualBox lab only · nothing on real hardware yet</dd>
              </dl>
            </div>
          </div>
          <p className="hint">illustration · the layers and settings are the real ones, the core load is not a measurement</p>
        </div>

        <div className="card tn tn-w fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">LAYERS {"//"} WHAT IT IS MADE OF</span><span className="k">each layer has one place where it is decided</span></div>
          <div className="tn-cols">
            <dl className="tel">
              <dt>linux + cachyos base</dt><dd>stable 7.3.8 as the pre-patched, signed tarball <b>cachyos-7.3.8-1</b>: ADIOS, AMD P-state fixes, the CPU menu, -O3</dd>
              <dt>bore · dkms-clang</dt><dd>from CachyOS/kernel-patches · if either fails to apply, the sync stops</dd>
              <dt>reviewed patches</dt><dd>patchsets.list · pinned to a commit, a SHA-256 per patch · one that fails to apply is left out</dd>
              <dt>seed config</dt><dd>Void&apos;s linux7.3 dotconfig</dd>
            </dl>
            <dl className="tel">
              <dt>xcyOS policy</dt><dd>xcyos-tweaks.cfg · every group has its reason written beside it</dd>
              <dt>build gate</dt><dd>{KERNEL_GATE.length} symbols asserted after olddefconfig · one missing fails the build</dd>
              <dt>compiler</dt><dd>clang, ThinLTO, -O3 · tuned for Zen 5 on the x86-64 baseline</dd>
              <dt>autofdo</dt><dd>the recipe supports a profile · none has been recorded on real hardware yet</dd>
            </dl>
          </div>
        </div>

        <div className="card tn fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">SCHEDULERS {"//"} BORE · SCHED_EXT</span><span className="k">xcy scx</span></div>
          <p className="desc">BORE schedules by default. The kernel also carries sched_ext and the BTF it needs, so a BPF scheduler can take over while it runs and hand back to BORE when it stops.</p>
          <dl className="tel cl">
            <dt>sudo xcy scx on</dt><dd>scx_lavd, mode auto, at every boot</dd>
            <dt>sudo xcy scx on bpfland gaming</dt><dd>another scheduler, another mode</dd>
            <dt>xcy scx</dt><dd>who is scheduling</dd>
            <dt>sudo xcy scx off</dt><dd>BORE again</dd>
          </dl>
          <p className="hint">on installs void&apos;s scx and scx-loader and enables the runit service</p>
        </div>

        <div className="card tn fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">PATCH REVIEW {"//"} 134 READ</span><span className="k">patchsets.list</span></div>
          <p className="desc">Patches of other kernels get one verdict each. First review, 2026-12-10: linux-omarchy 7.3.6-17 against cachyos-7.3.8-1.</p>
          <div className="cfg"><span>5 taken</span><span>39 deferred</span><span>90 skipped</span></div>
          <ul className="fl">
            <li>Zen 5 reports its L2 TLB sizes correctly</li>
            <li>USB-C: one more poll after a command timeout</li>
            <li>Bluetooth id of an AM5 board (MT7927)</li>
            <li>AMD audio no longer races on resume from suspend</li>
            <li>amd-pmf: a use-after-free on unbind</li>
          </ul>
          <p className="hint">taken: read line by line and plain to judge · deferred: data path, scheduler or memory without an upstream review · 25 of the skipped are already in the cachyos tree</p>
        </div>

        <div className="card tn fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">FLAVORS {"//"} ONE TEMPLATE</span><span className="k">xcy flavor new NAME</span></div>
          <dl className="tel">
            <dt>xcyos-kernel</dt><dd><span className="nb">-mtune=znver5</span> <span className="nb">-O3</span> · portable, boots on any x86_64 · the build fails if native codegen leaks in</dd>
            <dt>xcyos-kernel-v3</dt><dd><span className="nb">-march=x86-64-v3</span> <span className="nb">-O3</span> · built, not booted yet</dd>
            <dt>xcyos-kernel-znver5</dt><dd><span className="nb">-march=znver5</span> <span className="nb">-O3</span> · for Zen 5 only</dd>
          </dl>
          <p className="hint">flavors are generated from the base template, share its patches and install beside it</p>
        </div>

        <div className="card tn fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">PIPELINE {"//"} A NEW RELEASE</span><span className="k">no hand edits</span></div>
          <dl className="tel cl">
            <dt>xcy sync kernel --check</dt><dd>exit 2: upstream has a newer kernel</dd>
            <dt>xcy sync kernel</dt><dd>resolve, fetch, stage, gate, write upstream.env</dd>
            <dt>xcy sync kernel --review</dt><dd>upstream patches without a verdict</dd>
            <dt>xcy build</dt><dd>xbps-src, in the Void build host</dd>
            <dt>xcy lab cycle</dt><dd>every scenario on an ISO with the new kernel</dd>
          </dl>
          <p className="hint">cold build 18 min on 16 cpus, 16,700 files · 8 min from the compiler cache</p>
        </div>

        <div className="card tn tn-w fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">POLICY {"//"} XCYOS-TWEAKS.CFG</span><span className="k">what the fragment turns on</span></div>
          <div className="tn-cols">
            <dl className="tel">
              <dt>memory</dt><dd>MGLRU · zram with zstd · THP on madvise · CGROUP_DMEM for VRAM accounting · lazy RCU</dd>
              <dt>i/o · network</dt><dd>ADIOS as the default I/O scheduler · BBR as the default TCP congestion control</dd>
              <dt>cpu</dt><dd>amd-pstate (active by default) · AMD_3D_VCACHE for X3D cache and frequency modes · 128 CPUs</dd>
              <dt>games</dt><dd>NTSYNC, which Wine 11 and Proton 11 use by default</dd>
            </dl>
            <dl className="tel">
              <dt>gpu</dt><dd>amdgpu, i915, xe and nouveau as modules · NVIDIA&apos;s open modules through DKMS, built with clang like the kernel</dd>
              <dt>sensors</dt><dd>nct6775 · nct6683 · it87 · k10temp · asus-ec · asus-wmi</dd>
              <dt>firmware</dt><dd>EFI_MIXED: 32-bit UEFI on a 64-bit CPU</dd>
              <dt>introspection</dt><dd>BTF for bpftrace and perf · /proc/config.gz · DWARF goes to the -dbg package, not the ISO</dd>
            </dl>
          </div>
        </div>

        <div className="card tn tn-w fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">LEFT OUT {"//"} AND WHY</span><span className="k">decisions the other way</span></div>
          <div className="tn-cols">
            <dl className="tel">
              <dt>NO_HZ_FULL · THP always</dt><dd>stutter on a desktop</dd>
              <dt>tracing switched off</dt><dd>FTRACE and KPROBES stay: without them perf and bpftrace break</dd>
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
