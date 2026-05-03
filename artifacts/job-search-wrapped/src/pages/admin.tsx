import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Ghost, Lock, RefreshCw, Send, LogOut, Users, Mail, Trophy, UserX, Loader2, CheckCircle2, XCircle, ChevronRight, FileDown, Search, SlidersHorizontal, X, TrendingUp, BarChart2, Flame, Clock, Zap, Target, Percent } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from "recharts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// ── Constants ─────────────────────────────────────────────────────────────────

const PERSONAS = [
  "The Grindset",
  "The Closer",
  "The Almost",
  "Spray & Pray Warrior",
  "The Sniper",
];

// ── Types ─────────────────────────────────────────────────────────────────────

interface AdminStats {
  totalSavedWraps: number;
  digestSubscribers: number;
  leaderboardOptIns: number;
  unsubscribed: number;
}

interface RecentResponse {
  rows: RecentWrap[];
  total: number;
  filtered: boolean;
}

interface SignupPoint {
  date: string;
  count: number;
}

interface PersonaPoint {
  persona: string;
  count: number;
}

interface AvgStats {
  meanApps: number | null;
  medianApps: number | null;
  medianResponseRate: number | null;
  medianGhostRate: number | null;
  medianDaysSearching: number | null;
  medianStreak: number | null;
  offerConversionPct: number | null;
  sampleSize: number;
}

const PERSONA_COLORS: Record<string, string> = {
  "The Grindset":        "hsl(var(--primary))",
  "The Closer":          "#f59e0b",
  "The Almost":          "#3b82f6",
  "Spray & Pray Warrior":"#f97316",
  "The Sniper":          "#a855f7",
  "Unknown":             "#6b7280",
};
const FALLBACK_COLORS = ["#10b981","#f59e0b","#3b82f6","#f97316","#a855f7","#ec4899","#6b7280"];

interface RecentWrap {
  id: number;
  email: string;
  persona: string | null;
  totalApplications: number | null;
  responseRate: number | null;
  totalOffers: number | null;
  digestOptIn: boolean;
  optedIntoLeaderboard: boolean;
  unsubscribedAt: string | null;
  lastDigestSentAt: string | null;
  createdAt: string;
}

// ── Lock screen ───────────────────────────────────────────────────────────────

function LockScreen({ onUnlock }: { onUnlock: (secret: string) => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(false);
    try {
      const res = await fetch("/api/admin/verify", {
        method: "POST",
        headers: { "x-admin-secret": password },
      });
      if (res.ok) {
        sessionStorage.setItem("jsw_admin_secret", password);
        onUnlock(password);
      } else {
        setError(true);
      }
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-background flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm space-y-8 text-center"
      >
        <div>
          <div className="flex items-center justify-center gap-2 mb-3">
            <Ghost className="w-7 h-7 text-primary" />
            <span className="font-black text-xl tracking-tighter">JSW Admin</span>
          </div>
          <p className="text-muted-foreground text-sm">Enter your admin secret to continue.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="password"
              placeholder="Admin secret"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pl-9"
              required
              autoFocus
            />
          </div>
          {error && (
            <p className="text-destructive text-sm flex items-center gap-1.5 justify-center">
              <XCircle className="w-3.5 h-3.5" /> Incorrect secret.
            </p>
          )}
          <Button type="submit" className="w-full font-bold" disabled={loading}>
            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            {loading ? "Verifying..." : "Unlock Dashboard"}
          </Button>
        </form>
      </motion.div>
    </div>
  );
}

// ── Stat card ─────────────────────────────────────────────────────────────────

function StatCard({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: React.ElementType;
  label: string;
  value: number | string;
  accent?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-card border border-border rounded-xl p-5 flex items-start gap-4"
    >
      <div className={`p-2.5 rounded-lg ${accent ?? "bg-primary/10"}`}>
        <Icon className={`w-5 h-5 ${accent ? "text-white" : "text-primary"}`} />
      </div>
      <div>
        <div className="text-2xl font-black">{value}</div>
        <div className="text-sm text-muted-foreground">{label}</div>
      </div>
    </motion.div>
  );
}

// ── Main dashboard ────────────────────────────────────────────────────────────

function Dashboard({ secret, onLogout }: { secret: string; onLogout: () => void }) {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [recent, setRecent] = useState<RecentWrap[]>([]);
  const [recentTotal, setRecentTotal] = useState(0);
  const [recentFiltered, setRecentFiltered] = useState(false);
  const [loading, setLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(false);
  const [digestStatus, setDigestStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [digestResult, setDigestResult] = useState<{ sent: number; failed: number; total: number } | null>(null);
  const [exporting, setExporting] = useState(false);

  // Chart state
  const [chartData, setChartData] = useState<SignupPoint[]>([]);
  const [chartDays, setChartDays] = useState<30 | 90>(30);
  const [chartGranularity, setChartGranularity] = useState<"daily" | "weekly">("daily");
  const [chartLoading, setChartLoading] = useState(false);
  const [personaData, setPersonaData] = useState<PersonaPoint[]>([]);
  const [personaLoading, setPersonaLoading] = useState(false);
  const [avgStats, setAvgStats] = useState<AvgStats | null>(null);

  // Filter state
  const [q, setQ] = useState("");
  const [persona, setPersona] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const headers = { "x-admin-secret": secret };

  const hasFilters = q.trim() !== "" || persona !== "all" || dateFrom !== "" || dateTo !== "";

  const clearFilters = () => { setQ(""); setPersona("all"); setDateFrom(""); setDateTo(""); };

  const fetchChart = useCallback(async (days: number, granularity: string) => {
    setChartLoading(true);
    try {
      const res = await fetch(`/api/admin/signups?days=${days}&granularity=${granularity}`, { headers });
      if (res.ok) setChartData(await res.json());
    } finally {
      setChartLoading(false);
    }
  }, [secret]);

  const fetchPersonas = useCallback(async () => {
    setPersonaLoading(true);
    try {
      const res = await fetch("/api/admin/personas", { headers });
      if (res.ok) setPersonaData(await res.json());
    } finally {
      setPersonaLoading(false);
    }
  }, [secret]);

  const fetchAverages = useCallback(async () => {
    const res = await fetch("/api/admin/averages", { headers });
    if (res.ok) setAvgStats(await res.json());
  }, [secret]);

  const fetchRecent = useCallback(async (filters: { q: string; persona: string; dateFrom: string; dateTo: string }) => {
    setTableLoading(true);
    try {
      const params = new URLSearchParams({ limit: "100" });
      if (filters.q.trim())       params.set("q", filters.q.trim());
      if (filters.persona !== "all") params.set("persona", filters.persona);
      if (filters.dateFrom)       params.set("dateFrom", filters.dateFrom);
      if (filters.dateTo)         params.set("dateTo", filters.dateTo);
      const res = await fetch(`/api/admin/recent?${params}`, { headers });
      if (res.ok) {
        const data: RecentResponse = await res.json();
        setRecent(data.rows);
        setRecentTotal(data.total);
        setRecentFiltered(data.filtered);
      }
    } finally {
      setTableLoading(false);
    }
  }, [secret]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes] = await Promise.all([
        fetch("/api/admin/stats", { headers }),
        fetchRecent({ q: "", persona: "all", dateFrom: "", dateTo: "" }),
        fetchChart(30, "daily"),
        fetchPersonas(),
        fetchAverages(),
      ]);
      if (statsRes.ok) setStats(await statsRes.json());
    } finally {
      setLoading(false);
    }
  }, [secret, fetchRecent, fetchChart, fetchPersonas, fetchAverages]);

  useEffect(() => { void load(); }, [load]);

  // Re-fetch chart when controls change
  useEffect(() => {
    void fetchChart(chartDays, chartGranularity);
  }, [chartDays, chartGranularity, fetchChart]);

  // Debounced re-fetch when filters change
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      void fetchRecent({ q, persona, dateFrom, dateTo });
    }, 400);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [q, persona, dateFrom, dateTo, fetchRecent]);

  const sendDigest = async () => {
    setDigestStatus("sending");
    try {
      const res = await fetch("/api/digest/send", {
        method: "POST",
        headers: { ...headers, "x-digest-secret": secret },
      });
      if (res.ok) {
        const data = await res.json();
        setDigestResult(data);
        setDigestStatus("done");
      } else {
        setDigestStatus("error");
      }
    } catch {
      setDigestStatus("error");
    }
  };

  const exportCsv = async () => {
    setExporting(true);
    try {
      const res = await fetch("/api/admin/export", { headers });
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const date = new Date().toISOString().slice(0, 10);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `jsw-export-${date}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // silently fail — user will notice no download happened
    } finally {
      setExporting(false);
    }
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

  return (
    <div className="min-h-[100dvh] bg-background text-foreground">
      {/* Header */}
      <div className="border-b border-border/50 sticky top-0 z-50 bg-background/90 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-sm">
            <Ghost className="w-5 h-5 text-primary" />
            JSW Admin
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="ghost" onClick={() => void load()} disabled={loading}>
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
            <Button size="sm" variant="ghost" onClick={onLogout} className="text-muted-foreground">
              <LogOut className="w-4 h-4 mr-1.5" /> Logout
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">

        {/* Stats grid */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard icon={Mail} label="Total saved wraps" value={stats.totalSavedWraps} />
            <StatCard icon={Users} label="Digest subscribers" value={stats.digestSubscribers} accent="bg-primary" />
            <StatCard icon={Trophy} label="Leaderboard opt-ins" value={stats.leaderboardOptIns} />
            <StatCard icon={UserX} label="Unsubscribed" value={stats.unsubscribed} />
          </div>
        )}

        {loading && !stats && (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        )}

        {/* Community averages */}
        {avgStats && avgStats.sampleSize > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card border border-border rounded-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-primary" />
                <h2 className="font-bold text-lg">Community averages</h2>
              </div>
              <span className="text-xs text-muted-foreground">
                based on {avgStats.sampleSize} user{avgStats.sampleSize !== 1 ? "s" : ""}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
              {[
                {
                  icon: Mail,
                  label: "Median apps",
                  value: avgStats.medianApps != null ? `${avgStats.medianApps}` : "—",
                  sub: avgStats.meanApps != null ? `mean ${avgStats.meanApps}` : undefined,
                },
                {
                  icon: Zap,
                  label: "Response rate",
                  value: avgStats.medianResponseRate != null ? `${avgStats.medianResponseRate}%` : "—",
                  accent: (avgStats.medianResponseRate ?? 0) >= 20 ? "text-primary" : "text-yellow-400",
                },
                {
                  icon: Ghost,
                  label: "Ghost rate",
                  value: avgStats.medianGhostRate != null ? `${avgStats.medianGhostRate}%` : "—",
                  accent: (avgStats.medianGhostRate ?? 0) >= 50 ? "text-destructive" : "text-muted-foreground",
                },
                {
                  icon: Clock,
                  label: "Days searching",
                  value: avgStats.medianDaysSearching != null ? `${avgStats.medianDaysSearching}d` : "—",
                },
                {
                  icon: Flame,
                  label: "Best streak",
                  value: avgStats.medianStreak != null ? `${avgStats.medianStreak}d` : "—",
                },
                {
                  icon: Target,
                  label: "Offer rate",
                  value: avgStats.offerConversionPct != null ? `${avgStats.offerConversionPct}%` : "—",
                  accent: (avgStats.offerConversionPct ?? 0) >= 10 ? "text-primary" : "text-yellow-400",
                },
              ].map(({ icon: Icon, label, value, sub, accent }) => (
                <div key={label} className="bg-background/40 rounded-lg p-3 space-y-1 border border-border/30">
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Icon className="w-3.5 h-3.5" />
                    <span className="text-xs">{label}</span>
                  </div>
                  <div className={`text-xl font-black tabular-nums ${accent ?? ""}`}>{value}</div>
                  {sub && <div className="text-xs text-muted-foreground/60">{sub}</div>}
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Signups chart */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              <h2 className="font-bold text-lg">Signups over time</h2>
              {chartLoading && <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />}
            </div>
            <div className="flex items-center gap-2">
              {/* Granularity toggle */}
              <div className="flex rounded-md overflow-hidden border border-border text-xs font-semibold">
                {(["daily", "weekly"] as const).map((g) => (
                  <button
                    key={g}
                    onClick={() => setChartGranularity(g)}
                    className={`px-3 py-1.5 transition-colors ${
                      chartGranularity === g
                        ? "bg-primary text-primary-foreground"
                        : "bg-transparent text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {g.charAt(0).toUpperCase() + g.slice(1)}
                  </button>
                ))}
              </div>
              {/* Days toggle */}
              <div className="flex rounded-md overflow-hidden border border-border text-xs font-semibold">
                {([30, 90] as const).map((d) => (
                  <button
                    key={d}
                    onClick={() => setChartDays(d)}
                    className={`px-3 py-1.5 transition-colors ${
                      chartDays === d
                        ? "bg-primary text-primary-foreground"
                        : "bg-transparent text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {d}d
                  </button>
                ))}
              </div>
            </div>
          </div>

          {chartData.length === 0 && !chartLoading ? (
            <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">
              No signup data yet.
            </div>
          ) : (
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                  <defs>
                    <linearGradient id="signupGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="hsl(var(--primary))" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(d: string) => {
                      const dt = new Date(d + "T00:00:00Z");
                      return dt.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
                    }}
                    interval={chartGranularity === "weekly" ? 0 : Math.floor(chartData.length / 7)}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      fontSize: "12px",
                      color: "hsl(var(--foreground))",
                    }}
                    labelFormatter={(d: string) =>
                      new Date(d + "T00:00:00Z").toLocaleDateString("en-US", {
                        weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
                      })
                    }
                    formatter={(v: number) => [v, "signups"]}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    fill="url(#signupGradient)"
                    dot={false}
                    activeDot={{ r: 4, fill: "hsl(var(--primary))" }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Persona breakdown */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-primary" />
            <h2 className="font-bold text-lg">Persona breakdown</h2>
            {personaLoading && <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />}
          </div>

          {personaData.length === 0 && !personaLoading ? (
            <div className="h-40 flex items-center justify-center text-sm text-muted-foreground">
              No persona data yet.
            </div>
          ) : (() => {
            const total = personaData.reduce((s, p) => s + p.count, 0);
            return (
              <div className="flex flex-col sm:flex-row items-center gap-6">
                {/* Donut */}
                <div className="w-52 h-52 flex-shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={personaData}
                        dataKey="count"
                        nameKey="persona"
                        innerRadius="58%"
                        outerRadius="80%"
                        paddingAngle={2}
                        startAngle={90}
                        endAngle={-270}
                      >
                        {personaData.map((entry, i) => (
                          <Cell
                            key={entry.persona}
                            fill={PERSONA_COLORS[entry.persona] ?? FALLBACK_COLORS[i % FALLBACK_COLORS.length]}
                            stroke="transparent"
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          background: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "8px",
                          fontSize: "12px",
                          color: "hsl(var(--foreground))",
                        }}
                        formatter={(v: number, name: string) => [
                          `${v} (${total > 0 ? Math.round((v / total) * 100) : 0}%)`,
                          name,
                        ]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                {/* Legend */}
                <div className="flex-1 space-y-2 w-full">
                  {personaData.map((entry, i) => {
                    const pct = total > 0 ? Math.round((entry.count / total) * 100) : 0;
                    const color = PERSONA_COLORS[entry.persona] ?? FALLBACK_COLORS[i % FALLBACK_COLORS.length];
                    return (
                      <div key={entry.persona} className="space-y-0.5">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: color }} />
                            <span className="font-medium">{entry.persona}</span>
                          </div>
                          <span className="text-muted-foreground tabular-nums">
                            {entry.count} <span className="text-xs">({pct}%)</span>
                          </span>
                        </div>
                        {/* Bar */}
                        <div className="h-1 w-full rounded-full bg-border/50 overflow-hidden">
                          <motion.div
                            className="h-full rounded-full"
                            style={{ background: color }}
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{ duration: 0.6, ease: "easeOut", delay: i * 0.05 }}
                          />
                        </div>
                      </div>
                    );
                  })}
                  <div className="pt-1 text-xs text-muted-foreground border-t border-border/40">
                    {total} total saved wraps
                  </div>
                </div>
              </div>
            );
          })()}
        </div>

        {/* Actions */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <h2 className="font-bold text-lg">Actions</h2>
          <div className="flex flex-wrap gap-3 items-center">
            <Button
              onClick={() => void sendDigest()}
              disabled={digestStatus === "sending"}
              className="gap-2 font-bold"
            >
              {digestStatus === "sending" ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              {digestStatus === "sending" ? "Sending..." : "Send Weekly Digest Now"}
            </Button>

            <AnimatePresence>
              {digestStatus === "done" && digestResult && (
                <motion.span
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-1.5 text-sm text-primary"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {digestResult.sent} sent · {digestResult.failed} failed · {digestResult.total} total
                </motion.span>
              )}
              {digestStatus === "error" && (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex items-center gap-1.5 text-sm text-destructive"
                >
                  <XCircle className="w-4 h-4" /> Send failed — check server logs.
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          <div className="pt-1 border-t border-border/40 flex flex-wrap gap-3 items-center">
            <Button
              variant="outline"
              onClick={() => void exportCsv()}
              disabled={exporting}
              className="gap-2 font-semibold"
            >
              {exporting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileDown className="w-4 h-4" />
              )}
              {exporting ? "Preparing..." : "Export all to CSV"}
            </Button>
            <span className="text-xs text-muted-foreground">
              Downloads every saved wrap — id, email, persona, stats, opt-ins, timestamps.
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            In production the digest runs automatically every Sunday at 9:00 AM UTC. Use this button to trigger it manually or for testing.
          </p>
        </div>

        {/* Recent activity table */}
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-border/50 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-lg">Recent saves</h2>
                {recentFiltered && (
                  <span className="text-xs bg-primary/15 text-primary px-2 py-0.5 rounded-full font-semibold">
                    filtered
                  </span>
                )}
              </div>
              <span className="text-xs text-muted-foreground">
                {tableLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin inline" />
                ) : (
                  `${recentTotal} result${recentTotal !== 1 ? "s" : ""}`
                )}
              </span>
            </div>

            {/* Filter bar */}
            <div className="flex flex-wrap gap-2 items-center">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <Input
                  placeholder="Search email domain…"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  className="pl-8 h-8 text-sm"
                />
              </div>

              <Select value={persona} onValueChange={setPersona}>
                <SelectTrigger className="h-8 text-sm w-[170px]">
                  <SlidersHorizontal className="w-3.5 h-3.5 mr-1.5 text-muted-foreground" />
                  <SelectValue placeholder="All personas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All personas</SelectItem>
                  {PERSONAS.map((p) => (
                    <SelectItem key={p} value={p}>{p}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="h-8 px-2 text-sm rounded-md border border-input bg-background text-foreground"
                  title="From date"
                />
                <span className="text-muted-foreground text-xs">–</span>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="h-8 px-2 text-sm rounded-md border border-input bg-background text-foreground"
                  title="To date"
                />
              </div>

              {hasFilters && (
                <Button size="sm" variant="ghost" onClick={clearFilters} className="h-8 px-2 text-muted-foreground hover:text-foreground">
                  <X className="w-3.5 h-3.5 mr-1" /> Clear
                </Button>
              )}
            </div>
          </div>

          {recent.length === 0 && !tableLoading ? (
            <div className="py-12 text-center text-muted-foreground text-sm">
              {hasFilters ? "No results match your filters." : "No saves yet."}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/30">
                    {["Email", "Persona", "Apps", "Response", "Offers", "Digest", "LB", "Date"].map((h) => (
                      <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {recent.map((row, i) => (
                    <motion.tr
                      key={row.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: i * 0.02 }}
                      className="border-b border-border/20 hover:bg-primary/5 transition-colors"
                    >
                      <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground">{row.email}</td>
                      <td className="px-4 py-2.5 font-medium">{row.persona ?? "—"}</td>
                      <td className="px-4 py-2.5">{row.totalApplications ?? "—"}</td>
                      <td className="px-4 py-2.5">
                        {row.responseRate != null ? (
                          <span className="text-primary">{row.responseRate}%</span>
                        ) : "—"}
                      </td>
                      <td className="px-4 py-2.5">
                        {row.totalOffers != null && row.totalOffers > 0 ? (
                          <span className="text-yellow-400 font-bold">{row.totalOffers}</span>
                        ) : (row.totalOffers ?? "—")}
                      </td>
                      <td className="px-4 py-2.5">
                        {row.digestOptIn ? (
                          <span className="inline-flex items-center gap-1 text-primary text-xs font-semibold">
                            <CheckCircle2 className="w-3 h-3" /> Yes
                            {row.lastDigestSentAt && (
                              <span className="text-muted-foreground font-normal ml-1">
                                · {formatDate(row.lastDigestSentAt)}
                              </span>
                            )}
                          </span>
                        ) : (
                          <span className="text-muted-foreground text-xs">No</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        {row.optedIntoLeaderboard ? (
                          <span className="text-primary text-xs font-semibold">
                            <CheckCircle2 className="w-3 h-3 inline" />
                          </span>
                        ) : (
                          <span className="text-muted-foreground text-xs">—</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground whitespace-nowrap">
                        {formatDate(row.createdAt)}
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer hint */}
        <p className="text-xs text-muted-foreground/50 text-center pb-4">
          Admin accessible at <code className="font-mono">/admin</code> · Not linked in the public nav
          <ChevronRight className="w-3 h-3 inline ml-1" />
        </p>

      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function Admin() {
  const [secret, setSecret] = useState<string | null>(() =>
    sessionStorage.getItem("jsw_admin_secret")
  );

  const handleUnlock = (s: string) => setSecret(s);
  const handleLogout = () => {
    sessionStorage.removeItem("jsw_admin_secret");
    setSecret(null);
  };

  return (
    <AnimatePresence mode="wait">
      {secret ? (
        <motion.div key="dashboard" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <Dashboard secret={secret} onLogout={handleLogout} />
        </motion.div>
      ) : (
        <motion.div key="lock" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <LockScreen onUnlock={handleUnlock} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
