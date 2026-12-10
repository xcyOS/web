import { Fx, SectionHead } from "../chrome";

/** 05 / tuning: what the kernel build and the defaults package set */
export function Tuning() {
  return (
    <>
      <SectionHead id="tuning" n="05">tuning</SectionHead>
      <div className="tune">
      <div className="card tn tn-w fx rv"><Fx />
      <div className="tn-h"><span className="mon-sig">CPU // ZEN 4 · ZEN 5</span><span className="k">codegen · frequency · scheduling</span></div>
      <div className="tn-cols">
      <dl className="tel">
      <dt>znver5 flavour</dt><dd>-march=znver5 -O3 · native AVX-512 codegen</dd>
      <dt>portable flavour</dt><dd>-mtune=znver5 -O3 · boots on any x86_64</dd>
      <dt>lto</dt><dd>CONFIG_LTO_CLANG_THIN · whole-kernel LLVM ThinLTO</dd>
      </dl>
      <dl className="tel">
      <dt>amd_pstate</dt><dd>active · EPP driver, verified by xcy doctor</dd>
      <dt>epp</dt><dd>balance_performance · gamemode switches to performance</dd>
      <dt>preemption</dt><dd>CONFIG_PREEMPT=y · BORE on top of EEVDF</dd>
      </dl>
      </div>
      </div>
      <div className="card tn fx rv"><Fx />
      <div className="tn-h"><span className="mon-sig">KERNEL // BUILD GATE</span><span className="k">xcyos-kernel template</span></div>
      <p className="desc">The template refuses to finish if any of these symbols is missing after <code>olddefconfig</code>, so a patch-layer drift can never ship quietly.</p>
      <div className="cfg"><span>SCHED_BORE</span><span>LTO_CLANG_THIN</span><span>HZ_1000</span><span>PREEMPT</span><span>NO_HZ_IDLE</span><span>LRU_GEN</span><span>ZRAM_BACKEND_ZSTD</span><span>TCP_CONG_BBR</span><span>NTSYNC</span><span>AMD_3D_VCACHE</span><span>IKCONFIG_PROC</span></div>
      <p className="hint">the portable flavour also fails if X86_NATIVE_CPU leaks in</p>
      </div>
      <div className="card tn fx rv"><Fx />
      <div className="tn-h"><span className="mon-sig">RUNTIME // SYSCTL</span><span className="k">sysctl-99-xcyos.conf</span></div>
      <dl className="tel">
      <dt>vm.swappiness</dt><dd>100 · zram makes swap cheap</dd>
      <dt>vm.page-cluster</dt><dd>0 · single-page zram swap</dd>
      <dt>vm.vfs_cache_pressure</dt><dd>50 · keep dentries resident</dd>
      <dt>vm.dirty_bytes</dt><dd>256 MB · background at 64 MB</dd>
      <dt>vm.max_map_count</dt><dd>2147483642 · game allocators</dd>
      <dt>split_lock_mitigate</dt><dd>0 · no 10x split-lock stalls</dd>
      <dt>nmi_watchdog</dt><dd>0 · free the perf counter</dd>
      </dl>
      </div>
      <div className="card tn fx rv"><Fx />
      <div className="tn-h"><span className="mon-sig">STORAGE · MEMORY · NET</span><span className="k">xcyos-defaults</span></div>
      <dl className="tel">
      <dt>nvme / ssd</dt><dd>adios i/o scheduler</dd>
      <dt>spinning disk</dt><dd>bfq</dd>
      <dt>zram</dt><dd>50% of RAM · zstd · priority 100</dd>
      <dt>tcp</dt><dd>bbr · fastopen 3</dd>
      <dt>qdisc</dt><dd>cake · flow isolation</dd>
      <dt>initramfs</dt><dd>dracut · zstd · compress=&quot;zstd&quot;</dd>
      </dl>
      </div>
      <div className="card tn fx rv"><Fx />
      <div className="tn-h"><span className="mon-sig">XCY DOCTOR // CHECKS</span><span className="k">post-boot verification</span></div>
      <p className="desc"><code>xcy doctor</code> reads the running system and reports, <code>--json</code> for tools, <code>--trend</code> for per-kernel boot history. <code>--fix</code> is deliberately tiny: zram, bbr and cake, nothing else.</p>
      <div className="cfg dim"><span>kernel identity</span><span>kconfig symbols</span><span>micro-arch</span><span>cmdline audit</span><span>mitigations</span><span>cpufreq driver</span><span>microcode</span><span>i/o scheduler</span><span>zram</span><span>module compression</span><span>dkms</span><span>gpu drivers</span><span>nvidia</span><span>renderer</span><span>x3d vcache mode</span><span>rescue kernel</span><span>boot to session</span><span>login manager</span><span>authorization</span><span>networking</span></div>
      </div>
      </div>
    </>
  );
}
