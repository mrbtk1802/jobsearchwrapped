import { Router } from "express";
import { db, savedWraps } from "@workspace/db";
import { eq, isNull } from "drizzle-orm";
import crypto from "crypto";
import { Resend } from "resend";

const router = Router();

function getResend() {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("RESEND_API_KEY is not set");
  return new Resend(key);
}

function getFromAddress(): { from: string } {
  const addr = process.env.RESEND_FROM_EMAIL?.trim();
  const name = (process.env.RESEND_FROM_NAME?.trim() || "Job Search Wrapped").replace(/"/g, "");
  if (addr) return { from: `${name} <${addr}>` };
  // Resend test domain — delivers only to the account owner's verified email
  return { from: "Job Search Wrapped <onboarding@resend.dev>" };
}

function getAppOrigin(req: { headers: { host?: string } }): string {
  const domains = process.env.REPLIT_DOMAINS;
  if (domains) {
    const primary = domains.split(",")[0].trim();
    return `https://${primary}`;
  }
  const host = req.headers.host ?? "localhost";
  return host.startsWith("localhost") ? `http://${host}` : `https://${host}`;
}

function buildMagicLinkEmail({
  email,
  magicUrl,
  unsubscribeUrl,
  stats,
}: {
  email: string;
  magicUrl: string;
  unsubscribeUrl: string;
  stats?: {
    persona?: string;
    totalApplications?: number;
    responseRate?: number;
    totalOffers?: number;
  };
}): { subject: string; html: string; text: string } {
  const persona = stats?.persona ?? "Job Seeker";
  const apps = stats?.totalApplications ?? 0;
  const responseRate = stats?.responseRate ?? 0;
  const offers = stats?.totalOffers ?? 0;
  const subject = `Your Job Search Wrapped is saved 🎉`;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Your Job Search Wrapped</title>
</head>
<body style="margin:0;padding:0;background:#0a0a0a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#fff;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="560" cellpadding="0" cellspacing="0" style="background:#111;border:1px solid #222;border-radius:16px;overflow:hidden;max-width:560px;width:100%;">

          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#0a0a0a,#111);padding:40px 40px 32px;border-bottom:1px solid #222;">
              <div style="font-size:13px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#22c55e;margin-bottom:12px;">👻 Job Search Wrapped</div>
              <h1 style="margin:0;font-size:28px;font-weight:900;line-height:1.2;color:#fff;">
                Saved, ${persona}.
              </h1>
              <p style="margin:12px 0 0;font-size:15px;color:#888;line-height:1.5;">
                Your magic link is below — no password ever needed. Click it any time to revisit your full results.
              </p>
            </td>
          </tr>

          <!-- Stats snapshot -->
          <tr>
            <td style="padding:32px 40px 16px;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td width="33%" style="text-align:center;padding:16px 8px;background:#0a0a0a;border-radius:12px;border:1px solid #222;">
                    <div style="font-size:28px;font-weight:900;color:#fff;">${apps}</div>
                    <div style="font-size:11px;color:#666;text-transform:uppercase;letter-spacing:1px;margin-top:4px;">Applications</div>
                  </td>
                  <td width="4%"></td>
                  <td width="33%" style="text-align:center;padding:16px 8px;background:#0a0a0a;border-radius:12px;border:1px solid #222;">
                    <div style="font-size:28px;font-weight:900;color:#22c55e;">${responseRate}%</div>
                    <div style="font-size:11px;color:#666;text-transform:uppercase;letter-spacing:1px;margin-top:4px;">Response Rate</div>
                  </td>
                  <td width="4%"></td>
                  <td width="33%" style="text-align:center;padding:16px 8px;background:#0a0a0a;border-radius:12px;border:1px solid ${offers > 0 ? "#fbbf24" : "#222"};">
                    <div style="font-size:28px;font-weight:900;color:${offers > 0 ? "#fbbf24" : "#fff"};">${offers}</div>
                    <div style="font-size:11px;color:#666;text-transform:uppercase;letter-spacing:1px;margin-top:4px;">Offers</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- CTA -->
          <tr>
            <td style="padding:16px 40px 40px;">
              <a href="${magicUrl}" style="display:block;background:#22c55e;color:#000;text-decoration:none;text-align:center;padding:18px 24px;border-radius:12px;font-weight:900;font-size:16px;letter-spacing:0.5px;">
                View My Full Wrapped →
              </a>
              <p style="margin:16px 0 0;font-size:12px;color:#555;text-align:center;line-height:1.7;">
                Link valid for 30 days · No password required<br/>
                <span style="color:#444;">If the button doesn't work, copy this URL:</span><br/>
                <a href="${magicUrl}" style="color:#22c55e;word-break:break-all;font-size:11px;">${magicUrl}</a>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:20px 40px;border-top:1px solid #1a1a1a;text-align:center;">
              <p style="margin:0;font-size:11px;color:#444;line-height:1.8;">
                You received this because <strong style="color:#555;">${email}</strong> was used to save a Job Search Wrapped.<br/>
                We'll never send you unsolicited emails.<br/>
                <a href="${unsubscribeUrl}" style="color:#555;text-decoration:underline;">Unsubscribe</a>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`.trim();

  const text = `
Your Job Search Wrapped is saved, ${persona}.

Your stats:
- ${apps} applications sent
- ${responseRate}% response rate
- ${offers} offer${offers !== 1 ? "s" : ""}

View your full Wrapped (valid 30 days, no password):
${magicUrl}

---
You received this because ${email} saved a Job Search Wrapped.
To unsubscribe: ${unsubscribeUrl}
`.trim();

  return { subject, html, text };
}

// ── POST /save-wrap ─────────────────────────────────────────────────────────

router.post("/save-wrap", async (req, res): Promise<void> => {
  const { email, wrappedSessionId, optedIntoLeaderboard, digestOptIn, stats } = req.body as {
    email: string;
    wrappedSessionId: string;
    optedIntoLeaderboard?: boolean;
    digestOptIn?: boolean;
    stats?: {
      persona?: string;
      totalApplications?: number;
      responseRate?: number;
      interviewRate?: number;
      ghostRate?: number;
      daysSearching?: number;
      maxStreak?: number;
      peakWeekCount?: number;
      inferredIndustry?: string;
      totalOffers?: number;
    };
  };

  if (!email || !wrappedSessionId) {
    res.status(400).json({ error: "email and wrappedSessionId are required" });
    return;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    res.status(400).json({ error: "Invalid email" });
    return;
  }

  try {
    const magicLinkToken = crypto.randomBytes(32).toString("hex");
    const unsubscribeToken = crypto.randomBytes(32).toString("hex");
    const magicLinkExpiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    await db.insert(savedWraps).values({
      email,
      wrappedSessionId,
      optedIntoLeaderboard: optedIntoLeaderboard ?? false,
      digestOptIn: digestOptIn ?? false,
      persona: stats?.persona ?? null,
      totalApplications: stats?.totalApplications ?? null,
      responseRate: stats?.responseRate ?? null,
      interviewRate: stats?.interviewRate ?? null,
      ghostRate: stats?.ghostRate ?? null,
      daysSearching: stats?.daysSearching ?? null,
      maxStreak: stats?.maxStreak ?? null,
      peakWeekCount: stats?.peakWeekCount ?? null,
      inferredIndustry: stats?.inferredIndustry ?? null,
      totalOffers: stats?.totalOffers ?? null,
      magicLinkToken,
      magicLinkExpiresAt,
      unsubscribeToken,
    });

    req.log.info({ email, wrappedSessionId }, "Wrap saved — sending magic link");

    const origin = getAppOrigin(req);
    const magicUrl = `${origin}/wrapped/${wrappedSessionId}?token=${magicLinkToken}`;
    const unsubscribeUrl = `${origin}/unsubscribed?token=${unsubscribeToken}`;
    const { subject, html, text } = buildMagicLinkEmail({ email, magicUrl, unsubscribeUrl, stats });

    try {
      const resend = getResend();
      const { from } = getFromAddress();
      const { error: emailError } = await resend.emails.send({ from, to: [email], subject, html, text });
      if (emailError) {
        req.log.warn({ emailError, email }, "Resend error — wrap saved but email not sent");
      } else {
        req.log.info({ email }, "Magic link email sent");
      }
    } catch (emailErr) {
      req.log.warn({ emailErr, email }, "Email send failed — wrap saved");
    }

    res.json({ success: true, message: "Wrap saved! Check your email for your magic link." });
  } catch (err) {
    req.log.error(err, "Failed to save wrap");
    res.status(500).json({ error: "Failed to save wrap" });
  }
});

// ── GET /my-wrap ─────────────────────────────────────────────────────────────

router.get("/my-wrap", async (req, res): Promise<void> => {
  const { token } = req.query as { token?: string };
  if (!token) {
    res.status(400).json({ error: "Token required" });
    return;
  }

  try {
    const [wrap] = await db
      .select()
      .from(savedWraps)
      .where(eq(savedWraps.magicLinkToken, token))
      .limit(1);

    if (!wrap) {
      res.status(404).json({ error: "Link not found or expired" });
      return;
    }
    if (wrap.magicLinkExpiresAt && new Date() > wrap.magicLinkExpiresAt) {
      res.status(410).json({ error: "Link has expired" });
      return;
    }

    res.json({ wrappedSessionId: wrap.wrappedSessionId, email: wrap.email });
  } catch (err) {
    req.log.error(err, "Failed to look up wrap");
    res.status(500).json({ error: "Internal error" });
  }
});

// ── POST /unsubscribe ─────────────────────────────────────────────────────────

router.post("/unsubscribe", async (req, res): Promise<void> => {
  const { token } = req.query as { token?: string };
  if (!token) {
    res.status(400).json({ error: "Token required" });
    return;
  }

  try {
    const [wrap] = await db
      .select({ id: savedWraps.id, unsubscribedAt: savedWraps.unsubscribedAt })
      .from(savedWraps)
      .where(eq(savedWraps.unsubscribeToken, token))
      .limit(1);

    if (!wrap) {
      res.status(404).json({ error: "Unsubscribe link not found" });
      return;
    }

    if (wrap.unsubscribedAt) {
      // Already unsubscribed — idempotent success
      res.json({ success: true, message: "Already unsubscribed" });
      return;
    }

    await db
      .update(savedWraps)
      .set({ unsubscribedAt: new Date(), optedIntoLeaderboard: false })
      .where(eq(savedWraps.unsubscribeToken, token));

    req.log.info({ token }, "User unsubscribed");
    res.json({ success: true, message: "Unsubscribed successfully" });
  } catch (err) {
    req.log.error(err, "Failed to unsubscribe");
    res.status(500).json({ error: "Internal error" });
  }
});

// ── GET /unsubscribe (link fallback) ─────────────────────────────────────────
// Browsers sometimes prefetch links as GET. Accept GET and redirect to POST result.

router.get("/unsubscribe", async (req, res): Promise<void> => {
  const { token } = req.query as { token?: string };
  if (!token) {
    res.status(400).json({ error: "Token required" });
    return;
  }

  try {
    await db
      .update(savedWraps)
      .set({ unsubscribedAt: new Date(), optedIntoLeaderboard: false })
      .where(eq(savedWraps.unsubscribeToken, token));

    res.json({ success: true });
  } catch (err) {
    req.log.error(err, "GET unsubscribe failed");
    res.status(500).json({ error: "Internal error" });
  }
});

export default router;
