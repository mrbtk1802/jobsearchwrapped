import { Router, type IRouter } from "express";
import { db, waitlistTable, wrappedSessionsTable } from "@workspace/db";
import { sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/stats", async (_req, res): Promise<void> => {
  const [wrapsResult] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(wrappedSessionsTable);

  const [waitlistResult] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(waitlistTable);

  res.json({
    totalWraps: wrapsResult?.count ?? 0,
    totalWaitlist: waitlistResult?.count ?? 0,
  });
});

export default router;
