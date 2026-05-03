import { Router } from "express";
import { db, savedWraps } from "@workspace/db";
import { eq, and, isNull, isNotNull, count, desc, ilike, gte, lte, SQL, sql } from "drizzle-orm";

const router = Router();

function checkSecret(req: { headers: Record<string, string | string[] | undefined>; query: Record<string, unknown> }): boolean {
  const secret = process.env.ADMIN_SECRET;
  if (!secret) return false; // no secret set → locked
  const provided = (req.headers["x-admin-secret"] ?? req.query["secret"]) as string | undefined;
  return provided === secret;
}

// ── GET /api/admin/stats ──────────────────────────────────────────────────────

router.get("/admin/stats", async (req, res): Promise<void> => {
  if (!checkSecret(req)) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const [
      totalResult,
      digestResult,
      leaderboardResult,
      unsubscribedResult,
    ] = await Promise.all([
      db.select({ n: count() }).from(savedWraps),
      db.select({ n: count() }).from(savedWraps).where(
        and(eq(savedWraps.digestOptIn, true), isNull(savedWraps.unsubscribedAt))
      ),
      db.select({ n: count() }).from(savedWraps).where(
        eq(savedWraps.optedIntoLeaderboard, true)
      ),
      db.select({ n: count() }).from(savedWraps).where(
        isNotNull(savedWraps.unsubscribedAt)
      ),
    ]);

    res.json({
      totalSavedWraps: totalResult[0]?.n ?? 0,
      digestSubscribers: digestResult[0]?.n ?? 0,
      leaderboardOptIns: leaderboardResult[0]?.n ?? 0,
      unsubscribed: unsubscribedResult[0]?.n ?? 0,
    });
  } catch (err) {
    req.log.error(err, "admin/stats failed");
    res.status(500).json({ error: "Internal error" });
  }
});

// ── GET /api/admin/recent ─────────────────────────────────────────────────────

router.get("/admin/recent", async (req, res): Promise<void> => {
  if (!checkSecret(req)) { res.status(401).json({ error: "Unauthorized" }); return; }

  const limit = Math.min(Number(req.query["limit"] ?? 50), 200);
  const q        = (req.query["q"]        as string | undefined)?.trim();
  const persona  = (req.query["persona"]  as string | undefined)?.trim();
  const dateFrom = (req.query["dateFrom"] as string | undefined)?.trim();
  const dateTo   = (req.query["dateTo"]   as string | undefined)?.trim();

  // Build WHERE conditions
  const conditions: SQL[] = [];
  if (q)        conditions.push(ilike(savedWraps.email, `%${q}%`));
  if (persona)  conditions.push(eq(savedWraps.persona, persona));
  if (dateFrom) conditions.push(gte(savedWraps.createdAt, new Date(dateFrom)));
  if (dateTo) {
    const end = new Date(dateTo);
    end.setHours(23, 59, 59, 999);
    conditions.push(lte(savedWraps.createdAt, end));
  }

  try {
    const query = db
      .select({
        id: savedWraps.id,
        email: savedWraps.email,
        persona: savedWraps.persona,
        totalApplications: savedWraps.totalApplications,
        responseRate: savedWraps.responseRate,
        totalOffers: savedWraps.totalOffers,
        digestOptIn: savedWraps.digestOptIn,
        optedIntoLeaderboard: savedWraps.optedIntoLeaderboard,
        unsubscribedAt: savedWraps.unsubscribedAt,
        lastDigestSentAt: savedWraps.lastDigestSentAt,
        createdAt: savedWraps.createdAt,
      })
      .from(savedWraps)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(savedWraps.createdAt))
      .limit(limit);

    const rows = await query;

    // Mask email: show first 2 chars + domain
    const masked = rows.map((r) => {
      const [local, domain] = r.email.split("@");
      const maskedLocal = local.slice(0, 2) + "***";
      return { ...r, email: domain ? `${maskedLocal}@${domain}` : maskedLocal };
    });

    res.json({ rows: masked, total: masked.length, filtered: conditions.length > 0 });
  } catch (err) {
    req.log.error(err, "admin/recent failed");
    res.status(500).json({ error: "Internal error" });
  }
});

// ── GET /api/admin/export ─────────────────────────────────────────────────────
// Returns all saved wraps as a downloadable CSV file.

router.get("/admin/export", async (req, res): Promise<void> => {
  if (!checkSecret(req)) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const rows = await db
      .select({
        id: savedWraps.id,
        email: savedWraps.email,
        persona: savedWraps.persona,
        totalApplications: savedWraps.totalApplications,
        responseRate: savedWraps.responseRate,
        interviewRate: savedWraps.interviewRate,
        ghostRate: savedWraps.ghostRate,
        daysSearching: savedWraps.daysSearching,
        maxStreak: savedWraps.maxStreak,
        peakWeekCount: savedWraps.peakWeekCount,
        inferredIndustry: savedWraps.inferredIndustry,
        totalOffers: savedWraps.totalOffers,
        digestOptIn: savedWraps.digestOptIn,
        optedIntoLeaderboard: savedWraps.optedIntoLeaderboard,
        unsubscribedAt: savedWraps.unsubscribedAt,
        lastDigestSentAt: savedWraps.lastDigestSentAt,
        createdAt: savedWraps.createdAt,
      })
      .from(savedWraps)
      .orderBy(desc(savedWraps.createdAt));

    const COLS = [
      "id", "email", "persona",
      "totalApplications", "responseRate", "interviewRate", "ghostRate",
      "daysSearching", "maxStreak", "peakWeekCount", "inferredIndustry", "totalOffers",
      "digestOptIn", "optedIntoLeaderboard",
      "unsubscribedAt", "lastDigestSentAt", "createdAt",
    ] as const;

    const escape = (v: unknown): string => {
      if (v == null) return "";
      const s = String(v);
      if (s.includes(",") || s.includes('"') || s.includes("\n")) {
        return `"${s.replace(/"/g, '""')}"`;
      }
      return s;
    };

    const header = COLS.join(",");
    const body = rows
      .map((r) => COLS.map((c) => escape(r[c])).join(","))
      .join("\n");

    const date = new Date().toISOString().slice(0, 10);
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="jsw-export-${date}.csv"`);
    res.send(`${header}\n${body}`);
  } catch (err) {
    req.log.error(err, "admin/export failed");
    res.status(500).json({ error: "Internal error" });
  }
});

// ── GET /api/admin/signups ────────────────────────────────────────────────────
// Returns daily or weekly signup counts, zero-filled for missing dates.

router.get("/admin/signups", async (req, res): Promise<void> => {
  if (!checkSecret(req)) { res.status(401).json({ error: "Unauthorized" }); return; }

  const days        = Math.min(Number(req.query["days"]        ?? 30), 365);
  const granularity = (req.query["granularity"] as string | undefined) === "weekly" ? "week" : "day";

  try {
    const rows = await db.execute(sql`
      SELECT
        DATE_TRUNC(${granularity}, created_at AT TIME ZONE 'UTC')::date AS date,
        COUNT(*)::int AS count
      FROM saved_wraps
      WHERE created_at >= NOW() - (${days} || ' days')::interval
      GROUP BY 1
      ORDER BY 1 ASC
    `);

    // Build a full date map so gaps show as 0
    const byDate = new Map<string, number>();
    for (const r of rows.rows as { date: Date; count: number }[]) {
      byDate.set(r.date.toISOString().slice(0, 10), r.count);
    }

    const step = granularity === "week" ? 7 : 1;
    const result: { date: string; count: number }[] = [];
    const now = new Date();
    for (let i = days; i >= 0; i -= step) {
      const d = new Date(now);
      d.setUTCDate(d.getUTCDate() - i);
      const key = d.toISOString().slice(0, 10);
      // Round weekly keys to Monday
      if (granularity === "week") {
        const dow = d.getUTCDay();
        const monday = new Date(d);
        monday.setUTCDate(d.getUTCDate() - ((dow + 6) % 7));
        const wKey = monday.toISOString().slice(0, 10);
        if (!result.length || result[result.length - 1].date !== wKey) {
          result.push({ date: wKey, count: byDate.get(wKey) ?? 0 });
        }
      } else {
        result.push({ date: key, count: byDate.get(key) ?? 0 });
      }
    }

    res.json(result);
  } catch (err) {
    req.log.error(err, "admin/signups failed");
    res.status(500).json({ error: "Internal error" });
  }
});

// ── GET /api/admin/averages ───────────────────────────────────────────────────
// Returns community-wide aggregate benchmarks using SQL percentile functions.

router.get("/admin/averages", async (req, res): Promise<void> => {
  if (!checkSecret(req)) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const result = await db.execute(sql`
      SELECT
        ROUND(AVG(total_applications))::int                                         AS mean_apps,
        ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY total_applications))::int AS median_apps,
        ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY response_rate))::int      AS median_response_rate,
        ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY ghost_rate))::int         AS median_ghost_rate,
        ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY days_searching))::int     AS median_days_searching,
        ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY max_streak))::int         AS median_streak,
        ROUND(
          100.0 * COUNT(*) FILTER (WHERE total_offers > 0) / NULLIF(COUNT(*), 0)
        )::int                                                                       AS offer_conversion_pct,
        COUNT(*) FILTER (WHERE total_applications IS NOT NULL)                      AS sample_size
      FROM saved_wraps
    `);

    const row = (result.rows as Record<string, number | null>[])[0] ?? {};
    res.json({
      meanApps:            row.mean_apps            ?? null,
      medianApps:          row.median_apps          ?? null,
      medianResponseRate:  row.median_response_rate ?? null,
      medianGhostRate:     row.median_ghost_rate    ?? null,
      medianDaysSearching: row.median_days_searching ?? null,
      medianStreak:        row.median_streak        ?? null,
      offerConversionPct:  row.offer_conversion_pct ?? null,
      sampleSize:          Number(row.sample_size ?? 0),
    });
  } catch (err) {
    req.log.error(err, "admin/averages failed");
    res.status(500).json({ error: "Internal error" });
  }
});

// ── GET /api/admin/personas ───────────────────────────────────────────────────
// Returns persona distribution counts across all saved wraps.

router.get("/admin/personas", async (req, res): Promise<void> => {
  if (!checkSecret(req)) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const rows = await db
      .select({ persona: savedWraps.persona, n: count() })
      .from(savedWraps)
      .groupBy(savedWraps.persona)
      .orderBy(desc(count()));

    const result = rows.map((r) => ({
      persona: r.persona ?? "Unknown",
      count: r.n,
    }));

    res.json(result);
  } catch (err) {
    req.log.error(err, "admin/personas failed");
    res.status(500).json({ error: "Internal error" });
  }
});

// ── POST /api/admin/verify ────────────────────────────────────────────────────
// Validates the secret without returning data — used by the frontend lock screen.

router.post("/admin/verify", (req, res): void => {
  if (!checkSecret(req)) { res.status(401).json({ ok: false }); return; }
  res.json({ ok: true });
});

export default router;
