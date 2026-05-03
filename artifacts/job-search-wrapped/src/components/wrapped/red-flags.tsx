import { motion } from "framer-motion";
import type { Application } from "@/hooks/use-applications";
import type { WrappedStats } from "@/lib/stats";

interface RedFlag {
  icon: string;
  headline: string;
  explanation: string;
  fix: string;
}

function buildFlags(apps: Application[], stats: WrappedStats): RedFlag[] {
  const flags: RedFlag[] = [];
  const n = apps.length;
  if (n === 0) return flags;

  const dayCount: Record<number, number> = {};
  for (const app of apps) {
    const d = new Date(app.dateApplied).getDay();
    dayCount[d] = (dayCount[d] || 0) + 1;
  }
  const sundayRate = (dayCount[0] || 0) / n;
  if (sundayRate > 0.2) {
    flags.push({
      icon: "📅",
      headline: "You apply most on Sundays",
      explanation: "Response rates are ~34% lower on weekend applications. Recruiter inboxes fill up and yours gets buried.",
      fix: "Batch your applications on Tuesday, Wednesday, or Thursday for the best visibility in recruiter queues.",
    });
  }

  const companyCounts: Record<string, number> = {};
  for (const app of apps) {
    const co = app.company.toLowerCase().trim();
    companyCounts[co] = (companyCounts[co] || 0) + 1;
  }
  const dupeEntries = Object.entries(companyCounts).filter(([, c]) => c >= 3);
  if (dupeEntries.length > 0) {
    flags.push({
      icon: "🔄",
      headline: `You've applied to the same ${dupeEntries.length > 1 ? `${dupeEntries.length} companies` : dupeEntries[0][0]} 3+ times`,
      explanation: "Repeated applications to the same company suggest a positioning issue. They have a specific profile in mind.",
      fix: "Research their recent hires on LinkedIn. Mirror the exact skills and framing visible in their team profiles.",
    });
  }

  if (stats.responseRate < 10 && stats.totalApplications > 25) {
    flags.push({
      icon: "📋",
      headline: "High volume, low response — the spray-and-pray isn't converting",
      explanation: `${stats.totalApplications} applications but only ${stats.responseRate}% heard back. Volume alone isn't the answer.`,
      fix: "Cut daily application count in half. Spend the other half personalizing the opening 3 lines of each application.",
    });
  }

  if (stats.ghostRate > 50) {
    flags.push({
      icon: "👻",
      headline: `${stats.ghostRate}% of companies never responded`,
      explanation: "Most candidates never follow up. A single email recovers roughly 30% of ghosted applications.",
      fix: "7 days after applying with no word, send a 3-sentence follow-up: re-express interest, reference the role, ask for next steps.",
    });
  }

  const weekData = [...stats.applicationsPerWeek].sort((a, b) => a.week.localeCompare(b.week));
  if (weekData.length >= 4) {
    let gapWeeks = 0;
    for (let i = 1; i < weekData.length; i++) {
      const diff = Math.round(
        (new Date(weekData[i].week).getTime() - new Date(weekData[i - 1].week).getTime()) / (7 * 86400000)
      );
      if (diff > 2) gapWeeks += diff - 1;
    }
    if (gapWeeks >= 2) {
      flags.push({
        icon: "⏸️",
        headline: `${gapWeeks}+ weeks with no applications detected`,
        explanation: "Gaps in cadence reset your pipeline momentum. Companies forget you exist.",
        fix: "Set a floor of 3 applications per week even on slow weeks. Consistency compounds over intensity.",
      });
    }
  }

  if (stats.totalApplications > 20 && stats.totalInterviews === 0) {
    flags.push({
      icon: "📄",
      headline: "20+ applications, zero interviews — the resume may be the bottleneck",
      explanation: "Getting through the first screen is a resume optimization problem before it's anything else.",
      fix: "Run your resume through a free ATS checker. Match job description keywords exactly in your skills section.",
    });
  }

  return flags;
}

export function RedFlagDetector({ apps, stats }: { apps: Application[]; stats: WrappedStats }) {
  const flags = buildFlags(apps, stats);
  if (flags.length === 0) return null;

  return (
    <section className="py-12 px-4">
      <motion.h2
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="text-3xl font-black mb-1"
      >
        Patterns We Noticed 🔍
      </motion.h2>
      <p className="text-muted-foreground text-sm mb-8">
        Your data revealed some patterns. Here's what they mean and what to do about it.
      </p>

      <div className="space-y-4 max-w-3xl">
        {flags.map((flag, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1 }}
            className="rounded-xl border border-border bg-card/50 p-5 space-y-3"
          >
            <div className="flex items-start gap-3">
              <span className="text-2xl shrink-0 leading-none mt-0.5">{flag.icon}</span>
              <div>
                <div className="font-bold text-foreground mb-1">{flag.headline}</div>
                <div className="text-sm text-muted-foreground">{flag.explanation}</div>
              </div>
            </div>
            <div className="ml-9 p-3 rounded-lg bg-primary/5 border border-primary/20 text-sm">
              <span className="font-bold text-primary">✅ Fix It: </span>
              {flag.fix}
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
