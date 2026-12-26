/** oxcy subcommands shown in the rotating list: [command, what it does] */
export const COMMANDS: readonly (readonly [string, string])[] = [
  ["install --guided", "every question first, offline"], ["update", "detached · snapshots · resumable"], ["rollback", "make a snapshot the system"], ["rollback --to TAG", "packages back to a frozen release"],
  ["track testing", "follow a channel"], ["doctor", "post-boot checks"], ["gpu plan", "drivers for this machine"], ["update --stale", "what still runs replaced code"],
  ["boot timeline", "where a boot spent its time"], ["pkg why PKG", "why a package is here"], ["scx on", "a sched_ext scheduler, opt-in"], ["theme set", "one palette, every surface"], ["firewall", "nftables, protected from the start"], ["gate", "one policy → polkit rules"],
  ["sync kernel --locked", "exactly the committed kernel"], ["repo build", "every changed package once"], ["repo publish --channel testing", "signed, resumable"], ["repo promote", "testing → stable, unchanged"],
  ["iso build", "the image · limine · offline repo"], ["lab cycle", "sync, image, boot qa, scenarios"], ["selftest", "every gate, side by side"], ["incident bundle", "a redacted tar for a bug report"],
  ["agent brief", "the checkout's state for an AI agent"],
];
