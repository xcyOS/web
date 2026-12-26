import { Fx } from "../fx";
import { blob } from "@/lib/tree";

/** 07 / tuning: what the kernel build and the defaults package set */
export function Tuning() {
  return (
    <>
      <div className="tune">
      <div className="card tn tn-w fx rv"><Fx />
      <div className="tn-h"><span className="mon-sig">CPU // ZEN 4 · ZEN 5</span><span className="k">codegen · frequency · scheduling</span></div>
      <div className="tn-cols">
      <dl className="tel">
      <dt>zen flavour</dt><dd>-march=znver4 -mtune=znver5 -O3 · AVX-512 codegen</dd>
      <dt>portable flavour</dt><dd>x86-64 baseline -O3 · boots on any x86_64</dd>
      <dt>lto</dt><dd>CONFIG_LTO_CLANG_THIN · whole-kernel LLVM ThinLTO</dd>
      </dl>
      <dl className="tel">
      <dt>amd_pstate</dt><dd>active · EPP driver, verified by oxcy doctor</dd>
      <dt>epp</dt><dd>balance_performance · gamemode switches to performance</dd>
      <dt>preemption</dt><dd>CONFIG_PREEMPT=y · BORE on top of EEVDF</dd>
      </dl>
      </div>
      </div>
      <div className="card tn fx rv"><Fx />
      <div className="tn-h"><span className="mon-sig">STORAGE · MEMORY · NET</span><a className="k ul" href={blob("system/srcpkgs/oxcy-tuning/files/60-linux-xcyos-iosched.rules")}>oxcy-tuning</a></div>
      <dl className="tel">
      <dt>nvme / ssd</dt><dd>adios i/o scheduler</dd>
      <dt>spinning disk</dt><dd>bfq</dd>
      <dt>zram</dt><dd>50% of RAM · zstd · priority 100</dd>
      <dt>tcp</dt><dd>bbr · fastopen 3</dd>
      <dt>qdisc</dt><dd>cake · flow isolation</dd>
      <dt>initramfs</dt><dd>dracut · zstd · <a className="ul" href={blob("system/srcpkgs/oxcy-defaults/files/dracut-xcyos.conf")}>dracut-xcyos.conf</a></dd>
      </dl>
      </div>
      <div className="card tn fx rv"><Fx />
      <div className="tn-h"><span className="mon-sig">OXCY DOCTOR // CHECKS</span><span className="k">post-boot verification</span></div>
      <p className="desc"><code>oxcy doctor</code> reads the running system and reports, <code>--json</code> for tools, <code>--trend</code> for per-kernel boot history. <code>--fix</code> is deliberately tiny: zram, bbr and cake, nothing else.</p>
      <div className="cfg dim"><span>kernel identity</span><span>kconfig symbols</span><span>micro-arch</span><span>cmdline audit</span><span>mitigations</span><span>cpufreq driver</span><span>microcode</span><span>i/o scheduler</span><span>zram</span><span>module compression</span><span>dkms</span><span>gpu drivers</span><span>nvidia</span><span>renderer</span><span>x3d vcache mode</span><span>rescue kernel</span><span>boot to session</span><span>login manager</span><span>authorization</span><span>networking</span></div>
      </div>
      </div>
    </>
  );
}
