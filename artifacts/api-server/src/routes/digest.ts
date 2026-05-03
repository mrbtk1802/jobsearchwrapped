import { Router } from "express";
import { db, savedWraps } from "@workspace/db";
import { eq, and, isNull, or, lt } from "drizzle-orm";
import { Resend } from "resend";
import cron from "node-cron";

const router = Router();

// ── helpers ───────────────────────────────────────────────────────────────────

function getResend() {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("RESEND_API_KEY is not set");
  return new Resend(key);
}

function getFromAddress(): string {
  const addr = process.env.RESEND_FROM_EMAIL?.trim();
  const name = (process.env.RESEND_FROM_NAME?.trim() || "Job Search Wrapped").replace(/"/g, "");
  if (addr) return `${name} <${addr}>`;
  return "Job Search Wrapped <onboarding@resend.dev>";
}

function getAppOrigin(): string {
  const domains = process.env.REPLIT_DOMAINS;
  if (domains) return `https://${domains.split(",")[0].trim()}`;
  return "http://localhost:80";
}

function getMotivation(persona: string | null, stats: {
  totalApplications: number | null;
  responseRate: number | null;
  totalOffers: number | null;
  ghostRate: number | null;
  daysSearching: number | null;
}): { headline: string; body: string } {
  const p = persona ?? "The Grindset";
  const offers = stats.totalOffers ?? 0;
  const response = stats.responseRate ?? 0;
  const ghost = stats.ghostRate ?? 0;

  if (p === "The Closer" || offers > 0) {
    return {
      headline: "You've already proven you can close.",
      body: "Use this week to reflect on what worked — and carry that energy into whatever comes next.",
    };
  }
  if (p === "The Almost") {
    return {
      headline: "You're making it to the room.",
      body: "Final rounds are hard. But you're getting there consistently. The offer is a matter of when, not if.",
    };
  }
  if (p === "Spray & Pray Warrior") {
    return {
      headline: "Volume is a tool, not a strategy.",
      body: "This week, try sending 5 highly targeted applications instead of 20 generic ones. Quality compounds.",
    };
  }
  if (p === "The Sniper") {
    return {
      headline: "Precision is your edge.",
      body: "You apply selectively and it shows. Stay patient — one well-researched application beats ten blind ones.",
    };
  }
  if (response > 40) {
    return {
      headline: "Your response rate is strong.",
      body: "Companies are noticing you. Keep applying at this pace and the interviews will convert.",
    };
  }
  if (ghost > 60) {
    return {
      headline: "The silence is loud, but it's not about you.",
      body: "High ghost rates are industry-wide right now. Try following up once, 5 days after applying — it works.",
    };
  }
  return {
    headline: "Every application is a step forward.",
    body: "The search is a marathon, not a sprint. Consistency this week beats intensity that burns you out.",
  };
}

function buildDigestEmail({
  email,
  persona,
  totalApplications,
  responseRate,
  totalOffers,
  daysSearching,
  ghostRate,
  inferredIndustry,
  trackUrl,
  wrappedUrl,
  unsubscribeUrl,
}: {
  email: string;
  persona: string | null;
  totalApplications: number | null;
  responseRate: number | null;
  totalOffers: number | null;
  daysSearching: number | null;
  ghostRate: number | null;
  inferredIndustry: string | null;
  trackUrl: string;
  wrappedUrl: string;
  unsubscribeUrl: string;
}): { subject: string; html: string; text: string } {
  const p = persona ?? "Job Seeker";
  const apps = totalApplications ?? 0;
  const rate = responseRate ?? 0;
  const days = daysSearching ?? 0;
  const offers = totalOffers ?? 0;
  const industry = inferredIndustry ?? "Software Engineering";
  const { headline, body } = getMotivation(persona, { totalApplications, responseRate, totalOffers, ghostRate, daysSearching });

  const weekNum = days > 0 ? Math.ceil(days / 7) : "?";
  const subject = `Week ${weekNum} check-in — keep the momentum going 💪`;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <title>${subject}</title>
</head>
<body style="margin:0;padding:0;background:#0a0a0a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#fff;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="560" cellpadding="0" cellspacing="0" style="background:#111;border:1px solid #222;border-radius:16px;overflow:hidden;max-width:560px;width:100%;">

          <!-- Header -->
          <tr>
            <td style="padding:32px 40px 24px;border-bottom:1px solid #1a1a1a;">
              <div style="font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#22c55e;margin-bottom:8px;">👻 Job Search Wrapped</div>
              <h1 style="margin:0 0 8px;font-size:22px;font-weight:900;color:#fff;">Week ${weekNum} check-in, ${p}.</h1>
              <p style="margin:0;font-size:14px;color:#666;">${industry} · ${apps} applications so far</p>
            </td>
          </tr>

          <!-- Motivation -->
          <tr>
            <td style="padding:28px 40px 20px;">
              <div style="background:#0a0a0a;border:1px solid #222;border-left:3px solid #22c55e;border-radius:8px;padding:20px 24px;">
                <h2 style="margin:0 0 8px;font-size:17px;font-weight:800;color:#fff;">${headline}</h2>
                <p style="margin:0;font-size:14px;color:#888;line-height:1.7;">${body}</p>
              </div>
            </td>
          </tr>

          <!-- Stats snapshot -->
          <tr>
            <td style="padding:4px 40px 24px;">
              <div style="font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#444;margin-bottom:12px;">Your last snapshot</div>
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td width="30%" style="text-align:center;padding:14px 6px;background:#0a0a0a;border-radius:10px;border:1px solid #1a1a1a;">
                    <div style="font-size:26px;font-weight:900;color:#fff;">${apps}</div>
                    <div style="font-size:10px;color:#555;text-transform:uppercase;letter-spacing:1px;margin-top:3px;">Applied</div>
                  </td>
                  <td width="4%"></td>
                  <td width="30%" style="text-align:center;padding:14px 6px;background:#0a0a0a;border-radius:10px;border:1px solid #1a1a1a;">
                    <div style="font-size:26px;font-weight:900;color:#22c55e;">${rate}%</div>
                    <div style="font-size:10px;color:#555;text-transform:uppercase;letter-spacing:1px;margin-top:3px;">Response</div>
                  </td>
                  <td width="4%"></td>
                  <td width="30%" style="text-align:center;padding:14px 6px;background:#0a0a0a;border-radius:10px;border:1px solid ${offers > 0 ? "#fbbf24" : "#1a1a1a"};">
                    <div style="font-size:26px;font-weight:900;color:${offers > 0 ? "#fbbf24" : "#fff"};">${offers}</div>
                    <div style="font-size:10px;color:#555;text-transform:uppercase;letter-spacing:1px;margin-top:3px;">Offers</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- CTAs -->
          <tr>
            <td style="padding:4px 40px 32px;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td width="48%">
                    <a href="${trackUrl}" style="display:block;background:#22c55e;color:#000;text-decoration:none;text-align:center;padding:14px;border-radius:10px;font-weight:900;font-size:14px;">Log This Week →</a>
                  </td>
                  <td width="4%"></td>
                  <td width="48%">
                    <a href="${wrappedUrl}" style="display:block;background:transparent;color:#22c55e;text-decoration:none;text-align:center;padding:14px;border-radius:10px;font-weight:700;font-size:14px;border:1px solid #22c55e30;">Update Wrapped →</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:16px 40px;border-top:1px solid #1a1a1a;text-align:center;">
              <p style="margin:0;font-size:11px;color:#444;line-height:1.8;">
                Weekly check-in sent to <strong style="color:#555;">${email}</strong><br/>
                <a href="${unsubscribeUrl}" style="color:#444;text-decoration:underline;">Unsubscribe from digest</a>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`.trim();

  const text = `Week ${weekNum} check-in — ${p}

${headline}

${body}

Your snapshot: ${apps} applications · ${rate}% response rate · ${offers} offer${offers !== 1 ? "s" : ""}

Log this week: ${trackUrl}
Update your Wrapped: ${wrappedUrl}

---
To unsubscribe from the weekly digest: ${unsubscribeUrl}`;

  return { subject, html, text };
}

// ── Core send function (shared by cron + manual trigger) ─────────────────────

export async function sendWeeklyDigest(logger?: { info: (msg: string) => void; warn: (msg: string) => void; error: (msg: string) => void }) {
  const log = logger ?? { info: console.log, warn: console.warn, error: console.error };

  const origin = getAppOrigin();

  // Deduplicate by email — use most recent wrap per email address
  const allSubscribers = await db
    .select()
    .from(savedWraps)
    .where(
      and(
        eq(savedWraps.digestOptIn, true),
        isNull(savedWraps.unsubscribedAt),
      )
    );

  // Deduplicate: one email per address (latest record wins)
  const byEmail = new Map<string, typeof allSubscribers[number]>();
  for (const row of allSubscribers) {
    const existing = byEmail.get(row.email);
    if (!existing || row.createdAt > existing.createdAt) {
      byEmail.set(row.email, row);
    }
  }

  const subscribers = [...byEmail.values()];
  log.info(`Sending weekly digest to ${subscribers.length} subscriber(s)`);

  const resend = getResend();
  const from = getFromAddress();
  let sent = 0;
  let failed = 0;

  for (const sub of subscribers) {
    const unsubscribeUrl = sub.unsubscribeToken
      ? `${origin}/unsubscribed?token=${sub.unsubscribeToken}`
      : `${origin}/unsubscribed`;

    const { subject, html, text } = buildDigestEmail({
      email: sub.email,
      persona: sub.persona,
      totalApplications: sub.totalApplications,
      responseRate: sub.responseRate,
      totalOffers: sub.totalOffers,
      daysSearching: sub.daysSearching,
      ghostRate: sub.ghostRate,
      inferredIndustry: sub.inferredIndustry,
      trackUrl: `${origin}/track`,
      wrappedUrl: `${origin}/wrapped`,
      unsubscribeUrl,
    });

    try {
      const { error } = await resend.emails.send({ from, to: [sub.email], subject, html, text });
      if (error) {
        log.warn(`Digest email failed for ${sub.email}: ${JSON.stringify(error)}`);
        failed++;
      } else {
        await db
          .update(savedWraps)
          .set({ lastDigestSentAt: new Date() })
          .where(eq(savedWraps.id, sub.id));
        sent++;
      }
    } catch (err) {
      log.warn(`Digest email exception for ${sub.email}: ${String(err)}`);
      failed++;
    }
  }

  log.info(`Weekly digest complete: ${sent} sent, ${failed} failed`);
  return { sent, failed, total: subscribers.length };
}

// ── POST /api/digest/send  (manual trigger — guard with DIGEST_SECRET) ────────

router.post("/digest/send", async (req, res): Promise<void> => {
  const secret = process.env.DIGEST_SECRET;
  const provided = req.headers["x-digest-secret"] ?? req.query["secret"];

  if (secret && provided !== secret) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const result = await sendWeeklyDigest({
      info: (m) => req.log.info(m),
      warn: (m) => req.log.warn(m),
      error: (m) => req.log.error(m),
    });
    res.json({ success: true, ...result });
  } catch (err) {
    req.log.error(err, "digest/send failed");
    res.status(500).json({ error: "Digest send failed" });
  }
});

// ── GET /api/digest/subscribers (count only — for admin visibility) ────────────

router.get("/digest/subscribers", async (req, res): Promise<void> => {
  const secret = process.env.DIGEST_SECRET;
  const provided = req.headers["x-digest-secret"] ?? req.query["secret"];
  if (secret && provided !== secret) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const rows = await db
      .select({ email: savedWraps.email })
      .from(savedWraps)
      .where(and(eq(savedWraps.digestOptIn, true), isNull(savedWraps.unsubscribedAt)));

    const unique = new Set(rows.map((r) => r.email)).size;
    res.json({ subscribers: unique });
  } catch (err) {
    req.log.error(err, "digest/subscribers failed");
    res.status(500).json({ error: "Internal error" });
  }
});

// ── Schedule (production only: Sundays at 9:00 AM UTC) ────────────────────────

if (process.env.NODE_ENV === "production") {
  cron.schedule("0 9 * * 0", async () => {
    await sendWeeklyDigest();
  }, { timezone: "UTC" });
}

export default router;
