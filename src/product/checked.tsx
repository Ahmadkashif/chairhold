import type { checkedVersions } from "./earlier";

/** What a person had checked before somebody changed it. */
export const Checked = ({ list }: { list: ReturnType<typeof checkedVersions> }) => list.length > 0 && <details><summary>Earlier checked versions: {list.length}</summary><ul className="log versions">{list.map((v) => <li key={v.id}><strong>{v.checked}</strong><span>{v.lines.map((l) => <small key={l}>{l}</small>)}</span><span>{v.changed}</span></li>)}</ul></details>;
