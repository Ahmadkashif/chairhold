import { db } from "../server/db.ts";
import { dayOf, today } from "../server/zone.ts";

/** How to count each limit of your own in product.config.ts. "members" and "storageMb" are counted by the kit. */
export const counters: Record<string, (workspaceId: string) => number> = {
  // Chairs added in this calendar month, by the station's own days.
  chairs: (id) => { const ws = { id }, month = today(ws).slice(0, 7), rows = db().prepare("select created_at from chair where workspace_id = ? and created_at >= ?").all(id, new Date(Date.now() - 33 * 86400_000).toISOString()) as { created_at: string }[]; return rows.filter((r) => dayOf(ws, r.created_at).startsWith(month)).length; },
};
