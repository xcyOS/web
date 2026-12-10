// React listens for every DOM event it knows on each of its roots, the CSS animation and transition
// events included. One listener for animationiteration anywhere in the document is enough to make
// the browser tick every running CSS animation on the main thread (about ten style passes a second
// on this page, which otherwise rests at zero), and nothing here uses React's onAnimation* or
// onTransition* props. This runs inline before React loads and keeps exactly those listeners off
// React's two roots: the document, and the route announcer that Next.js mounts (#__next-...).
// Listeners that code adds to its own elements are untouched. Production only.
export const QUIET_EVENTS =
  process.env.NODE_ENV === "production"
    ? `(function(){var a=EventTarget.prototype.addEventListener;EventTarget.prototype.addEventListener=function(t){if(/^(animation|transition)/.test(t)&&(this===document||/^__next/.test(this.id||"")))return;return a.apply(this,arguments)}})()`
    : "";
