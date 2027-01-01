import { type ChairRow, openChair } from "@/product/book";
import { linesFor } from "@/product/desk";
import { earlier } from "@/product/earlier";
import { noticePdf, recordPdf, tagPdf } from "@/product/paper";
import { tellAction } from "@/product/words";
import { api, download } from "@/server/api";
import { Oops } from "@/server/errors";
import { getShare, makeShare } from "@/server/share";

/** ?kind=tag, check-in, claim or record. */
export const GET = api(async ({ ws, params, req }) => {
  const kind = new URL(req.url).searchParams.get("kind"), row = ws.data.get<ChairRow>("chair", params.id, "That chair"), c = openChair(ws.data, row);
  const out = kind === "tag" ? await tagPdf(ws, c, (getShare(ws, "chair", row.id) ?? makeShare(ws, "chair", row.id)).url)
    : kind === "check-in" ? await noticePdf(ws, c, "check-in")
    : kind === "claim" && c.marks.harm ? await noticePdf(ws, c, "claim")
    : kind === "record" ? await recordPdf(ws, c, linesFor(ws.id, row.tag).map((l) => ({ at: l.at, who: l.user_name, what: `${tellAction(l.action)}${l.subject && l.subject !== row.tag ? `. ${l.subject.replace(`${row.tag}: `, "")}` : ""}${earlier(ws, l) && `. ${earlier(ws, l)}`}` }))) : null;
  if (!out) throw new Oops(404, "There is no such paper for this chair.");
  return download(out as Uint8Array<ArrayBuffer>, `chair-${row.tag}-${kind}.pdf`, "application/pdf", { inline: true });
});
