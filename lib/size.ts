/** the packages of the desktop, by name: the compositor, the shell, the login screen and the apps */
export const DESKTOP = /^(oxcyde|xcywm|xcysh|xcygreet|xcyfiles|xcyplay|xcyview|xcyshot)/;

/** bytes as people read them */
export const mb = (bytes: number) => (!bytes ? "0 KB" : bytes < 1e6 ? `${Math.max(1, Math.round(bytes / 1e3))} KB` : `${(bytes / 1e6).toFixed(bytes < 1e8 ? 1 : 0)} MB`);
