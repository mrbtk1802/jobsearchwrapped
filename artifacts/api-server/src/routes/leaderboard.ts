import { Router } from "express";
import { db, savedWraps } from "@workspace/db";
import { eq, desc, and, isNotNull } from "drizzle-orm";

const router = Router();

router.get("/leaderboard", async (req, res) => {
  try {
    const eligible = await db
      .select()
      .from(savedWraps)
      .where(and(eq(savedWraps.optedIntoLeaderboard, true), isNotNull(savedWraps.persona)))
      .orderBy(desc(savedWraps.createdAt))
      .limit(200);

    function mapEntry(row: typeof eligible[number], statLabel: string, keyStat: number) {
      const daysAgo = Math.floor(
        (Date.now() - new Date(row.createdAt).getTime()) / 86400000
      );
      return {
        persona: row.persona ?? "Anonymous Seeker",
        keyStat,
        statLabel,
        badge: keyStat > 100 ? "🔥" : keyStat > 50 ? "⚡" : keyStat > 20 ? "💪" : "🌱",
        daysAgo,
      };
    }

    const mostResilient = [...eligible]
      .sort((a, b) => (b.totalApplications ?? 0) - (a.totalApplications ?? 0))
      .slice(0, 5)
      .map((r) => mapEntry(r, "applications", r.totalApplications ?? 0));

    const bestConversion = eligible
      .filter((r) => (r.totalApplications ?? 0) >= 10 && r.interviewRate !== null)
      .sort((a, b) => (b.interviewRate ?? 0) - (a.interviewRate ?? 0))
      .slice(0, 5)
      .map((r) => mapEntry(r, "% interview rate", r.interviewRate ?? 0));

    const theGrinder = eligible
      .filter((r) => r.peakWeekCount !== null)
      .sort((a, b) => (b.peakWeekCount ?? 0) - (a.peakWeekCount ?? 0))
      .slice(0, 5)
      .map((r) => mapEntry(r, "apps in one week", r.peakWeekCount ?? 0));

    const ghostSurvivor = eligible
      .filter((r) => r.ghostRate !== null)
      .sort((a, b) => (b.ghostRate ?? 0) - (a.ghostRate ?? 0))
      .slice(0, 5)
      .map((r) => mapEntry(r, "% ghost rate", r.ghostRate ?? 0));

    res.json({ mostResilient, bestConversion, theGrinder, ghostSurvivor });
  } catch (err) {
    req.log.error(err, "Failed to fetch leaderboard");
    res.status(500).json({ error: "Failed to fetch leaderboard" });
  }
});

export default router;
