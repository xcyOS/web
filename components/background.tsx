/** The void behind the page: two sheets of stars, each a repeated tile drawn in CSS, and a few that
    blink. There is no script and no canvas here, so it is on screen with the first paint; where the
    browser can tie an animation to scrolling, the sheets lag behind the page (app/look.css). */
export function Background() {
  return (
    <div className="void" aria-hidden="true">
      <i className="far" /><i className="near" />
      {TWINKLES.map(([x, y, d]) => <b key={`${x}-${y}`} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} />)}
    </div>
  );
}
const TWINKLES = [[7, 22, 0], [16, 71, -3.1], [88, 14, -1.7], [94, 58, -5.2], [81, 86, -4.3], [4, 90, -2.4]] as const;
