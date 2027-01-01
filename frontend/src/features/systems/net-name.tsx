import { Fragment } from "react";

/** A net's name in full: it only breaks after a separator, so its end is never lost. */
export function NetName({ children }: { children: string }) {
  return <span className="[overflow-wrap:anywhere]">{(children || "—").split(/(?<=[_\-/ ])/).map((part, i) => <Fragment key={i}>{i ? <wbr /> : null}{part}</Fragment>)}</span>;
}
