import { useState } from "react";
import { motion } from "framer-motion";
import { Mail, Loader2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { WrappedStats } from "@/lib/stats";

export function EmailSavePrompt({
  wrappedId,
  stats,
}: {
  wrappedId: string | null;
  stats: WrappedStats;
}) {
  const [email, setEmail] = useState("");
  const [leaderboardOptIn, setLeaderboardOptIn] = useState(false);
  const [digestOptIn, setDigestOptIn] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wrappedId) return;
    setStatus("loading");
    try {
      const interviewRate =
        stats.totalApplications > 0
          ? Math.round((stats.totalInterviews / stats.totalApplications) * 100)
          : 0;

      const res = await fetch("/api/save-wrap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          wrappedSessionId: wrappedId,
          optedIntoLeaderboard: leaderboardOptIn,
          digestOptIn,
          stats: {
            persona: stats.persona,
            totalApplications: stats.totalApplications,
            responseRate: stats.responseRate,
            interviewRate,
            ghostRate: stats.ghostRate,
            daysSearching: stats.daysSearching,
            maxStreak: stats.maxStreak,
            peakWeekCount: stats.peakWeekCount ?? undefined,
            inferredIndustry: stats.inferredIndustry,
            totalOffers: stats.totalOffers,
          },
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error((data as { error?: string }).error ?? "Request failed");
      }
      setStatus("success");
    } catch (err) {
      setStatus("error");
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  };

  if (status === "success") {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="py-16 px-4 text-center space-y-4"
      >
        <CheckCircle2 className="w-14 h-14 text-primary mx-auto" />
        <h3 className="text-2xl font-bold">Check your inbox 📬</h3>
        <p className="text-muted-foreground max-w-sm mx-auto">
          Your magic link is on its way to{" "}
          <span className="text-foreground font-medium">{email}</span>.
          Click it any time to revisit your full Wrapped — no password ever needed.
        </p>
        {digestOptIn && (
          <p className="text-sm text-primary/70 max-w-sm mx-auto">
            You'll also get a short Sunday check-in email each week to keep the momentum going.
          </p>
        )}
      </motion.div>
    );
  }

  return (
    <section className="py-12 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="max-w-md mx-auto rounded-2xl border border-primary/20 bg-primary/5 p-8 space-y-6 text-center"
      >
        <Mail className="w-10 h-10 text-primary mx-auto" />
        <div>
          <h3 className="text-xl font-bold mb-2">Save your Wrapped</h3>
          <p className="text-muted-foreground text-sm">
            We'll email you a magic link so you can come back any time. No password. No spam.
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-4 text-left">
          <Input
            type="email"
            placeholder="you@grind.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="text-center"
          />

          <div className="space-y-2.5 px-1">
            <label className="flex items-start gap-2.5 text-sm text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={leaderboardOptIn}
                onChange={(e) => setLeaderboardOptIn(e.target.checked)}
                className="accent-primary w-4 h-4 mt-0.5 shrink-0"
              />
              <span>Submit my stats to the anonymous leaderboard</span>
            </label>
            <label className="flex items-start gap-2.5 text-sm text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={digestOptIn}
                onChange={(e) => setDigestOptIn(e.target.checked)}
                className="accent-primary w-4 h-4 mt-0.5 shrink-0"
              />
              <span>
                Send me a{" "}
                <span className="text-foreground font-medium">weekly Sunday check-in</span>
                {" "}— a short motivational email to keep my search on track
              </span>
            </label>
          </div>

          <Button
            type="submit"
            className="w-full font-bold"
            disabled={status === "loading" || !wrappedId}
          >
            {status === "loading" ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...
              </>
            ) : (
              "Email Me My Wrapped"
            )}
          </Button>

          {status === "error" && (
            <p className="text-destructive text-sm text-center">{errorMsg}</p>
          )}
          {!wrappedId && (
            <p className="text-xs text-muted-foreground text-center">
              <Loader2 className="w-3 h-3 inline animate-spin mr-1" />
              Generating your share link first...
            </p>
          )}
        </form>

        <p className="text-xs text-muted-foreground/60">
          One magic link email immediately. Weekly digest only if opted in. Unsubscribe any time.
        </p>
      </motion.div>
    </section>
  );
}
