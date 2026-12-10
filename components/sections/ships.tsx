import { Fx, SectionHead } from "../chrome";
import { SHIPS, SHIP_TAG, shipCount } from "@/lib/data/ships";

/** 06 / what ships: the niri package set of the ISO, group by group */
export function Ships() {
  return (
    <>
      <SectionHead id="ships" n="06">what ships</SectionHead>
      <div className="card ships fx rv">
        <Fx />
        <div className="ships-h"><span className="k">xcyos-mklive/packages.niri.txt · the niri set</span><span className="k"><b id="n-pk">{shipCount}</b> packages · <b id="n-grp">{SHIPS.length}</b> groups</span></div>
        <div className="ships-g" id="ships-g">
          {SHIPS.map(([group, packages]) => (
            <div className="sg" key={group}>
              <div className="sg-h"><span>{group}</span><b>{packages.length}</b></div>
              <ul>{packages.map(([name, tag]) => <li key={name}>{name}{tag ? <span className={tag}>{SHIP_TAG[tag]}</span> : null}</li>)}</ul>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
