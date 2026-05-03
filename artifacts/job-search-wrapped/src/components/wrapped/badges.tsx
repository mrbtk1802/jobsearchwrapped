import { motion } from "framer-motion";
import { Lock } from "lucide-react";
import type { WrappedStats } from "@/lib/stats";

interface BadgeDef {
  emoji: string;
  name: string;
  description: string;
  unlockHint: string;
  unlocked: boolean;
}

function computeBadges(stats: WrappedStats): BadgeDef[] {
  return [
    {
      emoji: "🔥",
      name: "On Fire",
      description: "Applied 7 days in a row without stopping.",
      unlockHint: "Apply 7 days in a row",
      unlocked: stats.maxStreak >= 7,
    },
    {
      emoji: "💀",
      name: "Battle Hardened",
      description: "Survived 60+ days in the arena. You're built different.",
      unlockHint: "Keep searching for 60+ days",
      unlocked: stats.daysSearching >= 60,
    },
    {
      emoji: "🎯",
      name: "The Sniper",
      description: "Under 20 applications, 2+ interviews. Precision over spam.",
      unlockHint: "Get 2+ interviews in under 20 apps",
      unlocked: stats.totalApplications < 20 && stats.totalInterviews >= 2,
    },
    {
      emoji: "👻",
      name: "Ghost Magnet",
      description: "More than half your applications vanished into the void.",
      unlockHint: "Get ghosted on 50%+ of applications",
      unlocked: stats.ghostRate > 50,
    },
    {
      emoji: "🦁",
      name: "Never Quit",
      description: "Kept applying through 10+ consecutive setbacks. That's character.",
      unlockHint: "Apply through 10+ consecutive rejections",
      unlocked: stats.maxConsecutiveRejections >= 10,
    },
    {
      emoji: "⚡",
      name: "Speed Runner",
      description: "First interview within 7 days. You hit the ground running.",
      unlockHint: "Get an interview within 7 days of your first app",
      unlocked: stats.daysToFirstInterview !== null && stats.daysToFirstInterview <= 7,
    },
    {
      emoji: "🏆",
      name: "The Closer",
      description: "You came, you applied, you conquered. At least one offer received.",
      unlockHint: "Receive at least 1 offer",
      unlocked: stats.totalOffers >= 1,
    },
    {
      emoji: "🧠",
      name: "The Strategist",
      description: "Spread your bets across 5+ different industries.",
      unlockHint: "Apply to 5+ different industries",
      unlocked: stats.uniqueIndustryCount >= 5,
    },
    {
      emoji: "💎",
      name: "FAANG Hunter",
      description: `Applied to ${stats.faangCompanies.length > 0 ? stats.faangCompanies.join(", ") : "the big ones"}. Bold move.`,
      unlockHint: "Apply to Google, Meta, Apple, Amazon, Netflix, or Microsoft",
      unlocked: stats.faangCompanies.length > 0,
    },
    {
      emoji: "🌊",
      name: "The Grinder",
      description: "10+ applications in a single week. You don't know the word 'quit'.",
      unlockHint: "Send 10+ applications in one week",
      unlocked: (stats.peakWeekCount ?? 0) >= 10,
    },
  ];
}

export function BadgesSection({ stats }: { stats: WrappedStats }) {
  const badges = computeBadges(stats);
  const unlocked = badges.filter((b) => b.unlocked);
  const locked = badges.filter((b) => !b.unlocked);
  const all = [...unlocked, ...locked];

  return (
    <section className="py-12 px-4">
      <motion.h2
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="text-3xl font-black mb-1"
      >
        Your Badges
      </motion.h2>
      <p className="text-muted-foreground mb-8 text-sm">
        {unlocked.length === 0
          ? "Keep going — badges are earned, not given. Every day is progress."
          : `${unlocked.length} of ${badges.length} unlocked. The rest are waiting for you.`}
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
        {all.map((badge, i) => (
          <motion.div
            key={badge.name}
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.06, type: "spring", bounce: 0.4 }}
          >
            <div
              className={`relative rounded-2xl p-4 text-center border h-full flex flex-col items-center gap-2 transition-all ${
                badge.unlocked
                  ? "bg-card border-primary/30 shadow-[0_0_24px_rgba(34,197,94,0.12)]"
                  : "bg-card/20 border-border/20 opacity-40 grayscale"
              }`}
            >
              {!badge.unlocked && (
                <div className="absolute top-2 right-2">
                  <Lock className="w-3 h-3 text-muted-foreground" />
                </div>
              )}
              <div className="text-4xl leading-none">{badge.emoji}</div>
              <div className="font-bold text-sm leading-tight">{badge.name}</div>
              <div className="text-xs text-muted-foreground leading-snug">
                {badge.unlocked ? badge.description : badge.unlockHint}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
