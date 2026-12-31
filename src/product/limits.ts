import { db } from "../server/db.ts";

/** How to count each limit of your own in product.config.ts. "members" and "storageMb" are counted by the kit. */
export const counters: Record<string, (workspaceId: string) => number> = {
  // Chairs added in this calendar month.
  chairs: (id) => (db().prepare("select count(*) n from chair where workspace_id = ? and created_at >= strftime('%Y-%m-01T00:00:00.000Z', 'now')").get(id) as { n: number }).n,
};
