import { useEffect, useState } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { Layout } from "@/components/layout";
import { Loader2, Trophy, Shield } from "lucide-react";

interface LeaderEntry {
  persona: string;
  keyStat: number;
  statLabel: string;
  badge: string;
  daysAgo: number;
}

interface LeaderboardData {
  mostResilient: LeaderEntry[];
  bestConversion: LeaderEntry[];
  theGrinder: LeaderEntry[];
  ghostSurvivor: LeaderEntry[];
}

const CATEGORIES = [
  {
    key: "mostResilient" as const,
    title: "Most Resilient",
    icon: "🦁",
    desc: "Highest number of applications — they never stopped swinging.",
  },
  {
    key: "bestConversion" as const,
    title: "Best Conversion",
    icon: "🎯",
    desc: "Highest interview rate with 10+ applications. Quality over quantity.",
  },
  {
    key: "theGrinder" as const,
    title: "The Grinder",
    icon: "🌊",
    desc: "Most applications in a single week. These people do not rest.",
  },
  {
    key: "ghostSurvivor" as const,
    title: "Ghost Survivor",
    icon: "👻",
    desc: "Most ghosts — and still standing. The ultimate test of resilience.",
  },
];

function LeaderCard({ entry, rank }: { entry: LeaderEntry; rank: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: rank * 0.05 }}
      className="flex items-center gap-4 p-4 rounded-xl bg-card/50 border border-border/50 hover:bg-card transition-colors"
    >
      <div
        className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-black shrink-0 ${
          rank === 0
            ? "bg-yellow-400/20 text-yellow-400 border border-yellow-400/40"
            : rank === 1
            ? "bg-zinc-400/20 text-zinc-400 border border-zinc-400/40"
            : rank === 2
            ? "bg-orange-700/20 text-orange-700 border border-orange-700/40"
            : "bg-card text-muted-foreground border border-border"
        }`}
      >
        {rank + 1}
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-bold truncate">{entry.persona}</div>
        <div className="text-sm text-muted-foreground">
          {entry.keyStat} {entry.statLabel}
        </div>
      </div>
      <div className="text-2xl shrink-0">{entry.badge}</div>
      <div className="text-xs text-muted-foreground shrink-0">
        {entry.daysAgo === 0 ? "today" : `${entry.daysAgo}d ago`}
      </div>
    </motion.div>
  );
}

export default function Leaderboard() {
  const [data, setData] = useState<LeaderboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch("/api/leaderboard")
      .then((r) => {
        if (!r.ok) throw new Error("Failed");
        return r.json();
      })
      .then((d) => {
        setData(d);
        setLoading(false);
      })
      .catch(() => {
        setError(true);
        setLoading(false);
      });
  }, []);

  return (
    <Layout>
      <div className="container mx-auto px-4 py-12 max-w-4xl">
        <div className="mb-10">
          <motion.h1
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl font-black mb-3"
          >
            <Trophy className="inline w-8 h-8 text-yellow-400 mr-3 -mt-1" />
            Leaderboard
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-muted-foreground"
          >
            The most determined job seekers in the arena — ranked anonymously by their stats.
          </motion.p>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-border bg-card/50 text-xs text-muted-foreground"
          >
            <Shield className="w-3 h-3 text-primary" />
            All entries are 100% anonymous. Your name is never shown.
          </motion.div>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-24 text-muted-foreground gap-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            Loading...
          </div>
        )}

        {error && (
          <div className="text-center py-24 text-muted-foreground space-y-4">
            <p>Could not load leaderboard right now.</p>
            <Link href="/wrapped" className="text-primary hover:underline text-sm">
              Generate your Wrapped to appear here →
            </Link>
          </div>
        )}

        {data && !loading && (
          <div className="grid md:grid-cols-2 gap-8">
            {CATEGORIES.map((cat) => {
              const entries = data[cat.key] ?? [];
              return (
                <motion.div
                  key={cat.key}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-4"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{cat.icon}</span>
                    <div>
                      <div className="font-bold text-lg">{cat.title}</div>
                      <div className="text-xs text-muted-foreground">{cat.desc}</div>
                    </div>
                  </div>
                  {entries.length === 0 ? (
                    <div className="py-8 text-center text-sm text-muted-foreground border border-dashed border-border rounded-xl">
                      No entries yet — generate your Wrapped to be first.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {entries.map((entry, i) => (
                        <LeaderCard key={i} entry={entry} rank={i} />
                      ))}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}

        <div className="mt-12 text-center">
          <Link
            href="/wrapped"
            className="text-primary hover:underline font-semibold text-sm"
          >
            Generate your Wrapped to submit your stats →
          </Link>
        </div>
      </div>
    </Layout>
  );
}
