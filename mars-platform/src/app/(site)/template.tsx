import type { ReactNode } from "react";

/** Remounted on every page change, so each page fades in. */
export default function Template({ children }: { children: ReactNode }) { return <div className="arrive">{children}</div>; }
