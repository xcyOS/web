import type { ReactNode } from "react";
import { DOWNLOAD, PUBLISHED } from "@/lib/links";

/** a file of the testing channel: a link once the channel is out, the bare text before that */
export const File = ({ name, className = "ul", children }: { name: string; className?: string; children: ReactNode }) => (PUBLISHED ? <a className={className} href={DOWNLOAD("testing", name)}>{children}</a> : <>{children}</>);

/** what a reader has to know before the first publish; nothing at all after it */
export const Waits = ({ children }: { children: ReactNode }) => (PUBLISHED ? null : <p className="hint waits"><span className="led plan" aria-hidden="true" /> {children}</p>);
