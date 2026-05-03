import { useMemo } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";
import { Layout } from "@/components/layout";
import { useApplications } from "@/hooks/use-applications";
import { useMood } from "@/hooks/use-mood";
import { computeStats } from "@/lib/stats";
import { TrendingUp, Target, Flame, Calendar } from "lucide-react";

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  color = "text-primary",
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  sub?: string;
  color?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-border bg-card/50 p-6 space-y-2"
    >
      <div className="flex items-center gap-2 text-muted-foreground text-sm">
        <Icon className={`w-4 h-4 ${color}`} />
        {label}
      </div>
      <div className="text-3xl font-black">{value}</div>
      {sub && <div className="text-xs text-muted-foreground">{sub}</div>}
    </motion.div>
  );
}

const MOOD_EMOJIS: Record<number, string> = { 1: "😭", 2: "😤", 3: "😐", 4: "💪", 5: "🚀" };
const MOOD_LABELS: Record<number, string> = {
  1: "Rough",
  2: "Frustrated",
  3: "Okay",
  4: "Motivated",
  5: "On Fire",
};

export default function Dashboard() {
  const { applications } = useApplications();
  const { moods, addMood, hasThisWeekMood } = useMood();

  const stats = useMemo(
    () => (applications.length > 0 ? computeStats(applications) : null),
    [applications]
  );

  const lastSevenDays = useMemo(() => {
    const counts: Record<string, number> = {};
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = d.toLocaleDateString("en-US", { weekday: "short" });
      counts[key] = 0;
    }
    const cutoff = new Date(today);
    cutoff.setDate(cutoff.getDate() - 6);
    for (const app of applications) {
      const d = new Date(app.dateApplied);
      if (d >= cutoff) {
        const key = d.toLocaleDateString("en-US", { weekday: "short" });
        if (key in counts) counts[key]++;
      }
    }
    return Object.entries(counts).map(([day, count]) => ({ day, count }));
  }, [applications]);

  const moodChartData = useMemo(
    () =>
      [...moods]
        .sort((a, b) => a.week.localeCompare(b.week))
        .slice(-8)
        .map((m) => ({
          week: new Date(m.week).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
          mood: m.mood,
        })),
    [moods]
  );

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const app of applications) {
      counts[app.status] = (counts[app.status] || 0) + 1;
    }
    return Object.entries(counts)
      .map(([status, count]) => ({ status, count }))
      .sort((a, b) => b.count - a.count);
  }, [applications]);

  if (applications.length === 0) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-20 text-center max-w-md space-y-4">
          <div className="text-5xl">📊</div>
          <h1 className="text-2xl font-bold">Your dashboard is ready</h1>
          <p className="text-muted-foreground">
            Start tracking applications and your weekly dashboard will fill in automatically.
          </p>
          <Link href="/track" className="text-primary hover:underline font-semibold">
            Start Tracking →
          </Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-10 max-w-5xl space-y-10">
        <div>
          <motion.h1
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl font-black mb-1"
          >
            Weekly Dashboard
          </motion.h1>
          <p className="text-muted-foreground text-sm">Your job search at a glance.</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard
            icon={Target}
            label="Total Apps"
            value={stats?.totalApplications ?? 0}
            sub="all time"
          />
          <StatCard
            icon={TrendingUp}
            label="Response Rate"
            value={`${stats?.responseRate ?? 0}%`}
            sub="got a reply"
            color="text-blue-400"
          />
          <StatCard
            icon={Flame}
            label="Current Streak"
            value={stats?.maxStreak ?? 0}
            sub="days in a row"
            color="text-orange-400"
          />
          <StatCard
            icon={Calendar}
            label="Days Searching"
            value={stats?.daysSearching ?? 0}
            sub="keep going"
            color="text-purple-400"
          />
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="rounded-2xl border border-border bg-card/50 p-6"
          >
            <h3 className="font-bold mb-4 text-sm text-muted-foreground uppercase tracking-wide">
              Apps This Week
            </h3>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={lastSevenDays}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#666" }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#666" }} axisLine={false} tickLine={false} width={24} />
                <Tooltip
                  contentStyle={{ background: "#111", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, fontSize: 12 }}
                  cursor={{ fill: "rgba(255,255,255,0.03)" }}
                />
                <Bar dataKey="count" fill="#22c55e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="rounded-2xl border border-border bg-card/50 p-6"
          >
            <h3 className="font-bold mb-4 text-sm text-muted-foreground uppercase tracking-wide">
              Application Breakdown
            </h3>
            <div className="space-y-3">
              {statusCounts.map(({ status, count }) => {
                const pct = Math.round((count / applications.length) * 100);
                const statusColors: Record<string, string> = {
                  applied: "bg-blue-400",
                  interviewing: "bg-primary",
                  offer: "bg-yellow-400",
                  rejected: "bg-red-400",
                  ghosted: "bg-zinc-600",
                };
                const color = statusColors[status] ?? "bg-zinc-500";
                return (
                  <div key={status} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="capitalize font-medium">{status}</span>
                      <span className="text-muted-foreground">{count} ({pct}%)</span>
                    </div>
                    <div className="h-2 bg-card rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.8, ease: "easeOut" }}
                        className={`h-full rounded-full ${color}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </div>

        {moodChartData.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="rounded-2xl border border-border bg-card/50 p-6"
          >
            <h3 className="font-bold mb-4 text-sm text-muted-foreground uppercase tracking-wide">
              Mood Over Time
            </h3>
            <ResponsiveContainer width="100%" height={160}>
              <LineChart data={moodChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="week" tick={{ fontSize: 10, fill: "#666" }} axisLine={false} tickLine={false} />
                <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 10, fill: "#666" }} axisLine={false} tickLine={false} width={18} />
                <Tooltip
                  contentStyle={{ background: "#111", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, fontSize: 12 }}
                  formatter={(val: number) => [MOOD_LABELS[val] ?? val, "Mood"]}
                />
                <Line type="monotone" dataKey="mood" stroke="#22c55e" strokeWidth={2} dot={{ fill: "#22c55e", r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </motion.div>
        )}

        {!hasThisWeekMood && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-primary/20 bg-primary/5 p-6 space-y-4 text-center"
          >
            <h3 className="font-bold">How are you feeling this week?</h3>
            <p className="text-sm text-muted-foreground">
              Takes 2 seconds. It'll show up in your Wrapped timeline.
            </p>
            <div className="flex justify-center gap-3">
              {([1, 2, 3, 4, 5] as const).map((level) => (
                <button
                  key={level}
                  onClick={() => addMood(level)}
                  className="text-3xl hover:scale-125 transition-transform p-1 rounded-xl hover:bg-white/5"
                  title={MOOD_LABELS[level]}
                >
                  {MOOD_EMOJIS[level]}
                </button>
              ))}
            </div>
          </motion.div>
        )}

        <div className="flex gap-4 text-sm">
          <Link href="/wrapped" className="text-primary hover:underline font-semibold">
            View Full Wrapped →
          </Link>
          <Link href="/track" className="text-muted-foreground hover:text-foreground">
            Track More Apps →
          </Link>
        </div>
      </div>
    </Layout>
  );
}
