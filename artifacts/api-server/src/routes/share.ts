import { Router } from "express";
import { db, savedWraps } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

// ── helpers ──────────────────────────────────────────────────────────────────

function getAppOrigin(req: { headers: { host?: string } }): string {
  const domains = process.env.REPLIT_DOMAINS;
  if (domains) return `https://${domains.split(",")[0].trim()}`;
  const host = req.headers.host ?? "localhost";
  return host.startsWith("localhost") ? `http://${host}` : `https://${host}`;
}

function buildOgImageSvg({
  persona,
  totalApplications,
  interviewRate,
  responseRate,
  ghostRate,
  totalOffers,
  daysSearching,
  inferredIndustry,
}: {
  persona: string;
  totalApplications: number;
  interviewRate: number;
  responseRate: number;
  ghostRate: number;
  totalOffers: number;
  daysSearching: number;
  inferredIndustry: string;
}): string {
  const year = new Date().getFullYear();
  const statItems = [
    { label: "Applied", value: String(totalApplications), color: "#ffffff" },
    { label: "Interview Rate", value: `${interviewRate}%`, color: "#ffffff" },
    { label: "Response", value: `${responseRate}%`, color: "#22c55e" },
    { label: "Ghosted", value: `${ghostRate}%`, color: "#f97316" },
    { label: "Offers", value: String(totalOffers), color: totalOffers > 0 ? "#facc15" : "#ffffff" },
  ];

  const statBoxWidth = 184;
  const statBoxHeight = 110;
  const statBoxGap = 16;
  const statsStartX = 56;
  const statsStartY = 470;

  const statBoxes = statItems
    .map((s, i) => {
      const x = statsStartX + i * (statBoxWidth + statBoxGap);
      return `
      <g>
        <rect x="${x}" y="${statsStartY}" width="${statBoxWidth}" height="${statBoxHeight}" rx="16" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.1)" stroke-width="1"/>
        <text x="${x + 16}" y="${statsStartY + 32}" font-family="system-ui, -apple-system, sans-serif" font-size="14" fill="rgba(255,255,255,0.4)" font-weight="500">${s.label}</text>
        <text x="${x + 16}" y="${statsStartY + 82}" font-family="system-ui, -apple-system, sans-serif" font-size="44" fill="${s.color}" font-weight="900">${s.value}</text>
      </g>`;
    })
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="glow" cx="15%" cy="20%" r="55%">
      <stop offset="0%" stop-color="#22c55e" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#0a0a0a" stop-opacity="0"/>
    </radialGradient>
    <pattern id="grid" x="0" y="0" width="60" height="60" patternUnits="userSpaceOnUse">
      <path d="M 60 0 L 0 0 0 60" fill="none" stroke="#22c55e" stroke-width="0.5" opacity="0.12"/>
    </pattern>
  </defs>

  <!-- Background -->
  <rect width="1200" height="630" fill="#0a0a0a"/>
  <rect width="1200" height="630" fill="url(#grid)"/>
  <rect width="1200" height="630" fill="url(#glow)"/>

  <!-- Ghost watermark -->
  <text x="920" y="520" font-size="320" opacity="0.04" font-family="system-ui">👻</text>

  <!-- Header row -->
  <text x="56" y="72" font-family="system-ui, -apple-system, sans-serif" font-size="16" fill="#22c55e" font-weight="800" letter-spacing="3">JOB SEARCH WRAPPED · ${year}</text>
  <text x="1144" y="72" font-family="system-ui, -apple-system, sans-serif" font-size="16" fill="rgba(255,255,255,0.3)" font-weight="500" text-anchor="end">${inferredIndustry} · ${daysSearching}d</text>

  <!-- Persona label -->
  <text x="56" y="148" font-family="system-ui, -apple-system, sans-serif" font-size="15" fill="rgba(255,255,255,0.3)" font-weight="600" letter-spacing="4" text-transform="uppercase">PERSONA</text>

  <!-- Persona value — scale font-size to fit long names -->
  <text x="56" y="${persona.length > 14 ? 248 : 264}" font-family="system-ui, -apple-system, sans-serif" font-size="${persona.length > 14 ? 72 : 92}" fill="#ffffff" font-weight="900" letter-spacing="-2">${persona.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</text>

  <!-- Divider -->
  <line x1="56" y1="420" x2="1144" y2="420" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>

  <!-- Stat boxes -->
  ${statBoxes}
</svg>`;
}

function buildOgHtml({
  origin,
  wrappedId,
  title,
  description,
  imageUrl,
}: {
  origin: string;
  wrappedId: string;
  title: string;
  description: string;
  imageUrl: string;
}): string {
  const redirectUrl = `${origin}/wrapped/${wrappedId}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <title>${title.replace(/</g, "&lt;")}</title>

  <!-- Open Graph -->
  <meta property="og:type" content="website"/>
  <meta property="og:site_name" content="Job Search Wrapped"/>
  <meta property="og:title" content="${title.replace(/"/g, "&quot;")}"/>
  <meta property="og:description" content="${description.replace(/"/g, "&quot;")}"/>
  <meta property="og:image" content="${imageUrl}"/>
  <meta property="og:image:width" content="1200"/>
  <meta property="og:image:height" content="630"/>
  <meta property="og:url" content="${redirectUrl}"/>

  <!-- Twitter Card -->
  <meta name="twitter:card" content="summary_large_image"/>
  <meta name="twitter:title" content="${title.replace(/"/g, "&quot;")}"/>
  <meta name="twitter:description" content="${description.replace(/"/g, "&quot;")}"/>
  <meta name="twitter:image" content="${imageUrl}"/>

  <!-- Redirect real users to the SPA -->
  <meta http-equiv="refresh" content="0;url=${redirectUrl}"/>
  <script>window.location.replace(${JSON.stringify(redirectUrl)});</script>
</head>
<body>
  <p>Redirecting… <a href="${redirectUrl}">Click here if not redirected</a></p>
</body>
</html>`;
}

// ── GET /api/share/:id  ───────────────────────────────────────────────────────
// Social crawlers hit this; real users are immediately redirected to the SPA.

router.get("/share/:id", async (req, res): Promise<void> => {
  const { id } = req.params;
  if (!id) { res.status(400).send("Missing id"); return; }

  const origin = getAppOrigin(req);

  try {
    // Best-effort lookup — no auth required (public share page)
    const [wrap] = await db
      .select()
      .from(savedWraps)
      .where(eq(savedWraps.wrappedSessionId, id))
      .limit(1);

    const persona = wrap?.persona ?? "The Grindset";
    const apps = wrap?.totalApplications ?? 0;
    const interviewRate = wrap?.interviewRate ?? 0;
    const responseRate = wrap?.responseRate ?? 0;
    const ghostRate = wrap?.ghostRate ?? 0;
    const offers = wrap?.totalOffers ?? 0;
    const days = wrap?.daysSearching ?? 0;
    const industry = wrap?.inferredIndustry ?? "Software Engineering";

    const title = `"${persona}" — Job Search Wrapped ${new Date().getFullYear()}`;
    const description =
      `${apps} applications · ${interviewRate}% interview rate · ${responseRate}% response rate` +
      (offers > 0 ? ` · ${offers} offer${offers > 1 ? "s" : ""}` : " · still grinding") +
      ` · Generate yours free`;

    const imageUrl = `${origin}/api/og-image/${id}`;

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.send(buildOgHtml({ origin, wrappedId: id, title, description, imageUrl }));
  } catch (err) {
    req.log.error(err, "OG share page error");
    res.redirect(302, `${origin}/wrapped/${id}`);
  }
});

// ── GET /api/og-image/:id  ───────────────────────────────────────────────────
// Returns an SVG card (1200×630) used as the og:image for social previews.

router.get("/og-image/:id", async (req, res): Promise<void> => {
  const { id } = req.params;

  try {
    const [wrap] = await db
      .select()
      .from(savedWraps)
      .where(eq(savedWraps.wrappedSessionId, id))
      .limit(1);

    const svg = buildOgImageSvg({
      persona: wrap?.persona ?? "The Grindset",
      totalApplications: wrap?.totalApplications ?? 0,
      interviewRate: wrap?.interviewRate ?? 0,
      responseRate: wrap?.responseRate ?? 0,
      ghostRate: wrap?.ghostRate ?? 0,
      totalOffers: wrap?.totalOffers ?? 0,
      daysSearching: wrap?.daysSearching ?? 0,
      inferredIndustry: wrap?.inferredIndustry ?? "Software Engineering",
    });

    res.setHeader("Content-Type", "image/svg+xml");
    res.setHeader("Cache-Control", "public, max-age=86400");
    res.send(svg);
  } catch (err) {
    req.log.error(err, "OG image error");
    res.status(500).send("Error generating image");
  }
});

export default router;
