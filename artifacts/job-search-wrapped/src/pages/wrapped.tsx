import { useState, useEffect, useRef, useMemo } from "react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer } from "recharts";
import { toPng } from "html-to-image";
import { useApplications } from "@/hooks/use-applications";
import { useMood } from "@/hooks/use-mood";
import { computeStats, WrappedStats } from "@/lib/stats";
import { useSaveWrapped } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { BadgesSection } from "@/components/wrapped/badges";
import { CompanyTierList } from "@/components/wrapped/company-tier";
import { IndustryBenchmark } from "@/components/wrapped/industry-benchmark";
import { WhatIfCalculator } from "@/components/wrapped/what-if-calculator";
import { RedFlagDetector } from "@/components/wrapped/red-flags";
import { TimelineStory } from "@/components/wrapped/timeline-story";
import { EmailSavePrompt } from "@/components/wrapped/email-save";
import {
  Ghost, Download, Loader2, Link as LinkIcon, Twitter, Linkedin,
  Copy, Check as CheckIcon, Zap, Heart, ChevronDown, ImageDown,
} from "lucide-react";

// ─── Cinematic steps ──────────────────────────────────────────────────────────

function Step({
  children,
  onNext,
  isLast,
}: {
  children: React.ReactNode;
  onNext?: () => void;
  isLast?: boolean;
}) {
  return (
    <div
      className="w-full h-full flex flex-col items-center justify-center relative"
      onClick={() => { if (!isLast && onNext) onNext(); }}
    >
      {children}
      {!isLast && (
        <div className="absolute bottom-8 left-0 right-0 flex justify-center opacity-50 animate-pulse">
          <p className="text-sm font-medium tracking-widest uppercase cursor-pointer">Tap to continue</p>
        </div>
      )}
    </div>
  );
}

function FunnelRow({
  label, value, total, color, delay,
}: {
  label: string; value: number; total: number; color: string; delay: number;
}) {
  const pct = total > 0 ? Math.max(5, (value / total) * 100) : 0;
  return (
    <div className="flex items-center gap-6 relative z-10 pl-6">
      <div className={`w-4 h-4 rounded-full ${color} absolute left-[14px] top-1/2 -translate-y-1/2 border-4 border-black`} />
      <div className="w-32 text-right font-bold text-lg md:text-xl shrink-0">{label}</div>
      <div className="flex-1 h-12 bg-card rounded-r-xl rounded-l-sm overflow-hidden relative">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ delay, duration: 1, ease: "easeOut" }}
          className={`h-full ${color} opacity-80`}
        />
        <div className="absolute inset-y-0 left-4 flex items-center font-black text-xl drop-shadow-md">{value}</div>
      </div>
    </div>
  );
}

// ─── Results hub sections ─────────────────────────────────────────────────────

function HeroStats({ stats }: { stats: WrappedStats }) {
  const interviewRate = stats.totalApplications > 0
    ? Math.round((stats.totalInterviews / stats.totalApplications) * 100) : 0;
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-12 px-4 max-w-4xl mx-auto w-full">
      {[
        { label: "Applications", value: stats.totalApplications, color: "text-foreground" },
        { label: "Interviews", value: stats.totalInterviews, color: "text-purple-400" },
        { label: "Interview Rate", value: `${interviewRate}%`, color: "text-primary" },
        { label: "Offers", value: stats.totalOffers, color: "text-yellow-400" },
      ].map((s) => (
        <motion.div
          key={s.label}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="rounded-2xl border border-border bg-card/50 p-5 text-center"
        >
          <div className={`text-4xl font-black ${s.color}`}>{s.value}</div>
          <div className="text-xs text-muted-foreground mt-1 uppercase tracking-wide">{s.label}</div>
        </motion.div>
      ))}
    </div>
  );
}

function PersonaReveal({ stats, mode }: { stats: WrappedStats; mode: "hype" | "roast" }) {
  const roastLines: Record<string, string> = {
    "The Closer": "You got an offer? Bold of you to stop now. The market doesn't care about loyalty.",
    "The Almost": "Always the runner-up. You're basically the silver medal of the job market.",
    "Spray & Pray Warrior": "Quantity strategy activated. Your ATS nemesis thanks you for the target practice.",
    "The Sniper": "Fewer apps than a minimalist's playlist. Hope precision is paying off.",
    "The Grindset": "Still in the arena. The scoreboard hasn't updated yet. Suspicious.",
  };
  const hypeLines: Record<string, string> = {
    "The Closer": "You got offers. You made it happen. This wasn't luck — it was earned.",
    "The Almost": "Multiple interviews with zero offers means you're competing at the highest level. That's the top 5%.",
    "Spray & Pray Warrior": "Consistency under uncertainty is underrated. You didn't stop. That's character.",
    "The Sniper": "Low volume, high precision. You understand the difference between busy and strategic.",
    "The Grindset": "You're still in it. The people who win are the ones still standing. That's you.",
  };

  const line = mode === "roast"
    ? roastLines[stats.persona] ?? "Solid mediocrity. The market has seen worse."
    : hypeLines[stats.persona] ?? "You are still here. That alone puts you ahead.";

  return (
    <section className="py-12 px-4 text-center max-w-2xl mx-auto">
      <motion.div
        key={`${stats.persona}-${mode}`}
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
      >
        <p className="text-sm uppercase tracking-widest text-muted-foreground mb-3 font-bold">Your Persona</p>
        <h2 className="text-5xl md:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary to-blue-400 mb-6 leading-none">
          {stats.persona}
        </h2>
        <AnimatePresence mode="wait">
          <motion.p
            key={line}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="text-lg text-muted-foreground leading-relaxed"
          >
            {line}
          </motion.p>
        </AnimatePresence>
      </motion.div>
    </section>
  );
}

function GhostSection({ stats, mode }: { stats: WrappedStats; mode: "hype" | "roast" }) {
  const hypeMsg = `${stats.ghostRate}% of companies weren't ready for you. Their loss — they missed out.`;
  const roastMsg = `${stats.ghostRate}% of companies read your name and chose silence. That's a choice.`;
  return (
    <section className="py-12 px-4 text-center max-w-2xl mx-auto">
      <motion.div
        initial={{ scale: 0, rotate: -90 }}
        whileInView={{ scale: 1, rotate: 0 }}
        viewport={{ once: true }}
        transition={{ type: "spring", bounce: 0.4 }}
        className="text-8xl mb-6 flex justify-center"
      >
        👻
      </motion.div>
      <motion.h2
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: 0.2 }}
        className="text-3xl md:text-5xl font-black mb-4"
      >
        <span className="text-primary">{stats.totalGhosts}</span> didn't write back.
      </motion.h2>
      <AnimatePresence mode="wait">
        <motion.p
          key={mode}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="text-lg text-muted-foreground italic font-serif"
        >
          "{mode === "hype" ? hypeMsg : roastMsg}"
        </motion.p>
      </AnimatePresence>
    </section>
  );
}

function ShareCard({
  stats,
  shareUrl,
  shareCardRef,
  saveWrapped,
  savedId,
  downloadCard,
  copyImageCard,
}: {
  stats: WrappedStats;
  shareUrl: string;
  shareCardRef: React.RefObject<HTMLDivElement | null>;
  saveWrapped: ReturnType<typeof useSaveWrapped>;
  savedId: string | null;
  downloadCard: () => void;
  copyImageCard: () => Promise<void>;
}) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedLinkedIn, setCopiedLinkedIn] = useState(false);
  const [copiedImage, setCopiedImage] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const interviewRate = stats.totalApplications > 0
    ? Math.round((stats.totalInterviews / stats.totalApplications) * 100) : 0;

  const tweetText = encodeURIComponent(
    `My Job Search Wrapped just hit:\n\n` +
    `📨 ${stats.totalApplications} applications\n` +
    `🎙️ ${stats.totalInterviews} interviews\n` +
    `👻 ${stats.ghostRate}% ghost rate\n` +
    (stats.totalOffers > 0 ? `🎉 ${stats.totalOffers} offer${stats.totalOffers > 1 ? "s" : ""}\n` : "") +
    `\nPersona: "${stats.persona}"\n\n` +
    `See yours → ${shareUrl}\n#JobSearch #JobSearchWrapped`
  );

  const linkedInPost =
    `My job search in numbers — Job Search Wrapped:\n\n` +
    `📨 ${stats.totalApplications} applications sent\n` +
    `🎙️ ${stats.totalInterviews} interviews · ${interviewRate}% interview rate\n` +
    `👻 ${stats.ghostRate}% of companies never replied\n` +
    (stats.totalOffers > 0 ? `🎉 ${stats.totalOffers} offer${stats.totalOffers > 1 ? "s" : ""} — made it\n` : "") +
    `\nPersona: "${stats.persona}"\n\n` +
    `If you're in the middle of the grind — keep going.\n\n` +
    `Generate yours → ${shareUrl}`;

  const handleCopyImage = async () => {
    setImageLoading(true);
    try {
      await copyImageCard();
      setCopiedImage(true);
      setTimeout(() => setCopiedImage(false), 3000);
    } finally {
      setImageLoading(false);
    }
  };

  return (
    <section className="py-12 px-4">
      <motion.h2
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="text-3xl font-black mb-2 text-center"
      >
        Share Your Season
      </motion.h2>
      <p className="text-muted-foreground text-center text-sm mb-8">Download or copy your card, then post it anywhere.</p>

      <div className="max-w-2xl mx-auto space-y-6">
        {/* ── The actual card captured by html-to-image ── */}
        <div
          ref={shareCardRef}
          style={{ width: 1200, height: 630, transform: "scale(0.5)", transformOrigin: "top left", marginBottom: -315 }}
          className="bg-[#0a0a0a] rounded-3xl overflow-hidden relative flex flex-col"
        >
          {/* Background grid */}
          <div className="absolute inset-0 opacity-[0.03]"
            style={{ backgroundImage: "linear-gradient(#22c55e 1px,transparent 1px),linear-gradient(90deg,#22c55e 1px,transparent 1px)", backgroundSize: "60px 60px" }}
          />
          {/* Green glow top-left */}
          <div className="absolute -top-32 -left-32 w-[500px] h-[500px] rounded-full"
            style={{ background: "radial-gradient(circle, rgba(34,197,94,0.15) 0%, transparent 70%)" }}
          />
          {/* Ghost watermark */}
          <div className="absolute bottom-8 right-12 opacity-[0.04]" style={{ fontSize: 280, lineHeight: 1 }}>👻</div>

          <div className="flex-1 flex flex-col justify-between p-14 relative z-10">
            {/* Top row */}
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[#22c55e] font-black text-lg uppercase tracking-[0.2em] mb-3">
                  Job Search Wrapped · {new Date().getFullYear()}
                </div>
                <div className="text-white/40 text-2xl font-medium">{stats.inferredIndustry}</div>
              </div>
              <div className="text-right">
                <div className="text-white/30 text-xl">{stats.daysSearching} days searching</div>
                {stats.maxStreak > 1 && (
                  <div className="text-[#22c55e]/60 text-xl mt-1">🔥 {stats.maxStreak}-day streak</div>
                )}
              </div>
            </div>

            {/* Persona — centerpiece */}
            <div className="my-2">
              <div className="text-white/30 text-2xl font-semibold uppercase tracking-widest mb-2">Persona</div>
              <div className="text-white font-black leading-none" style={{ fontSize: 88 }}>{stats.persona}</div>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-5 gap-6">
              {[
                { label: "Applied", value: stats.totalApplications, color: "#fff" },
                { label: "Interviews", value: stats.totalInterviews, color: "#fff" },
                { label: "Response Rate", value: `${stats.responseRate}%`, color: "#22c55e" },
                { label: "Ghost Rate", value: `${stats.ghostRate}%`, color: "#f97316" },
                { label: "Offers", value: stats.totalOffers, color: stats.totalOffers > 0 ? "#facc15" : "#fff" },
              ].map(({ label, value, color }) => (
                <div key={label} className="bg-white/5 rounded-2xl p-5 border border-white/10">
                  <div className="text-white/40 text-xl font-medium mb-2">{label}</div>
                  <div className="font-black text-5xl leading-none" style={{ color }}>{value}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Action buttons ── */}
        <div className="space-y-3 pt-2">
          <div className="grid grid-cols-2 gap-3">
            <Button size="lg" className="w-full font-bold h-12" onClick={downloadCard}>
              <Download className="w-4 h-4 mr-2" /> Download
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="w-full font-bold h-12"
              onClick={handleCopyImage}
              disabled={imageLoading}
            >
              {imageLoading ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : copiedImage ? (
                <CheckIcon className="w-4 h-4 mr-2 text-primary" />
              ) : (
                <ImageDown className="w-4 h-4 mr-2" />
              )}
              {copiedImage ? "Copied!" : "Copy Image"}
            </Button>
          </div>

          <a href={`https://twitter.com/intent/tweet?text=${tweetText}`} target="_blank" rel="noreferrer">
            <Button variant="outline" className="w-full h-11 gap-2">
              <Twitter className="w-4 h-4" /> Share on X
            </Button>
          </a>
          <Button
            variant="outline"
            className="w-full h-11 gap-2"
            onClick={() => {
              navigator.clipboard.writeText(linkedInPost);
              setCopiedLinkedIn(true);
              setTimeout(() => setCopiedLinkedIn(false), 3000);
              setTimeout(() => window.open(
                `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
                "_blank", "noreferrer"
              ), 400);
            }}
          >
            <Linkedin className="w-4 h-4" />
            {copiedLinkedIn ? <><CheckIcon className="w-4 h-4 text-primary mr-1" /> Copied + opening LinkedIn...</> : "Share on LinkedIn"}
          </Button>

          {saveWrapped.isPending && (
            <div className="text-center text-sm text-muted-foreground flex items-center justify-center gap-2 py-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Generating share link...
            </div>
          )}
          {savedId && (
            <div className="p-3 bg-primary/10 rounded-lg flex items-center justify-between text-sm border border-primary/20">
              <span className="truncate mr-4 text-primary font-mono text-xs">{shareUrl}</span>
              <Button
                size="sm" variant="ghost"
                className="h-8 shrink-0 hover:bg-primary/20 text-primary"
                onClick={() => { navigator.clipboard.writeText(shareUrl); setCopiedLink(true); setTimeout(() => setCopiedLink(false), 2000); }}
              >
                {copiedLink ? <><CheckIcon className="w-4 h-4 mr-1" /> Copied!</> : <><Copy className="w-4 h-4 mr-1" /> Copy link</>}
              </Button>
            </div>
          )}

          <div className="pt-4 flex justify-center gap-6">
            <Link href="/" className="text-muted-foreground hover:text-foreground text-sm">← Home</Link>
            <Link href="/dashboard" className="text-primary hover:underline text-sm font-semibold">Dashboard →</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function Wrapped() {
  const [, setLocation] = useLocation();
  const { applications } = useApplications();
  const { moods } = useMood();
  const [stats, setStats] = useState<WrappedStats | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [mode, setMode] = useState<"hype" | "roast">("hype");
  const [showResults, setShowResults] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);

  const saveWrapped = useSaveWrapped();
  const shareCardRef = useRef<HTMLDivElement>(null);

  const computedStats = useMemo(
    () => (applications.length >= 3 ? computeStats(applications) : null),
    [applications]
  );

  useEffect(() => {
    if (applications.length < 3) { setLocation("/track"); return; }
    setStats(computedStats);
  }, [applications, setLocation, computedStats]);

  // Build cinematic steps
  const steps = useMemo(() => {
    if (!stats) return [];
    const list = [
      // 1. App count
      <Step key="count" onNext={() => setCurrentStep((p) => p + 1)}>
        <div className="space-y-8 text-center">
          <motion.h2 initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1 }} className="text-4xl md:text-6xl font-bold text-muted-foreground">You applied to</motion.h2>
          <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.5, type: "spring", bounce: 0.5 }} className="text-8xl md:text-[12rem] font-black text-primary tracking-tighter">{stats.totalApplications}</motion.div>
          <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.5, duration: 1 }} className="text-3xl md:text-5xl font-bold">companies.</motion.h2>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.5, duration: 1 }} className="text-xl text-muted-foreground pt-8">That took real courage.</motion.p>
        </div>
      </Step>,

      // 2. Funnel
      <Step key="funnel" onNext={() => setCurrentStep((p) => p + 1)}>
        <div className="w-full max-w-2xl mx-auto space-y-12">
          <h2 className="text-4xl font-bold text-center">The Grind Pipeline</h2>
          <div className="space-y-6 relative">
            <div className="absolute left-8 top-8 bottom-8 w-1 bg-border rounded-full" />
            <FunnelRow label="Applications" value={stats.totalApplications} total={stats.totalApplications} color="bg-blue-500" delay={0.2} />
            <FunnelRow label="Interviews" value={stats.totalInterviews} total={stats.totalApplications} color="bg-purple-500" delay={0.4} />
            <FunnelRow label="Offers" value={stats.totalOffers} total={stats.totalApplications} color="bg-primary" delay={0.6} />
          </div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }} className="text-center p-6 rounded-2xl bg-card border border-border">
            <div className="text-3xl font-black text-primary mb-2">{stats.totalApplications > 0 ? Math.round((stats.totalInterviews / stats.totalApplications) * 100) : 0}%</div>
            <div className="text-muted-foreground uppercase tracking-widest text-sm font-bold">Interview Rate</div>
          </motion.div>
        </div>
      </Step>,

      // 3. Ghosting
      <Step key="ghost" onNext={() => setCurrentStep((p) => p + 1)}>
        <div className="space-y-8 text-center">
          <motion.div initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }} transition={{ duration: 0.8, type: "spring" }} className="text-8xl md:text-9xl mb-8 flex justify-center">👻</motion.div>
          <motion.h2 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="text-4xl md:text-6xl font-bold"><span className="text-primary">{stats.totalGhosts}</span> companies</motion.h2>
          <motion.h3 initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.5 }} className="text-2xl md:text-4xl font-medium text-muted-foreground">weren't ready for you.</motion.h3>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.5 }} className="text-xl pt-8 italic font-serif">"Their loss — every single time."</motion.p>
        </div>
      </Step>,

      // 4. Peak week chart
      <Step key="peak" onNext={() => setCurrentStep((p) => p + 1)}>
        <div className="w-full max-w-4xl mx-auto space-y-10">
          <div className="text-center space-y-4">
            <h2 className="text-3xl font-bold text-muted-foreground">Your Peak Grind Week</h2>
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.5 }} className="text-5xl md:text-7xl font-black text-primary">
              {stats.peakWeekCount} <span className="text-2xl md:text-4xl text-foreground font-bold">apps</span>
            </motion.div>
            {stats.peakWeek && <p className="text-muted-foreground">Week of {new Date(stats.peakWeek).toLocaleDateString()}</p>}
          </div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 }} className="h-64 md:h-72 w-full bg-card/30 p-4 rounded-xl border border-border/50">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.applicationsPerWeek}>
                <XAxis dataKey="week" stroke="#888" fontSize={11} tickFormatter={(v) => new Date(v).toLocaleDateString(undefined, { month: "short", day: "numeric" })} />
                <Tooltip contentStyle={{ background: "#0a0a0a", border: "1px solid #333", borderRadius: 8 }} labelFormatter={(v) => new Date(v as string).toLocaleDateString()} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                <Bar dataKey="count" fill="hsl(142 71% 45%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </motion.div>
        </div>
      </Step>,

      // 5. Persona
      <Step key="persona" onNext={() => setCurrentStep((p) => p + 1)}>
        <div className="space-y-8 text-center max-w-2xl mx-auto px-4">
          <motion.h2 initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="text-3xl text-muted-foreground uppercase tracking-widest font-bold">Your Job Search Persona</motion.h2>
          <motion.h1 initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.5, type: "spring", bounce: 0.5 }} className="text-6xl md:text-8xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary to-blue-500">{stats.persona}</motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.5, duration: 1 }} className="text-xl text-muted-foreground">
            {stats.persona === "The Closer" && "You went in. You showed up. You got the bag."}
            {stats.persona === "The Almost" && "Multiple interviews, multiple close calls. You're competing at the top level."}
            {stats.persona === "Spray & Pray Warrior" && "Consistency under pressure. You didn't stop. That's the whole game."}
            {stats.persona === "The Sniper" && "Low volume, high precision. Strategic over scattered."}
            {stats.persona === "The Grindset" && "Still in the arena. That's where winners are made."}
          </motion.p>
        </div>
      </Step>,
    ];

    // 6. Offer card (conditional)
    if (stats.totalOffers > 0) {
      list.push(
        <Step key="offer" onNext={() => setCurrentStep((p) => p + 1)}>
          <div className="text-center">
            <motion.div initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1, type: "spring" }} className="text-[120px] leading-none mb-8">🎉</motion.div>
            <motion.h2 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="text-4xl md:text-6xl font-black text-yellow-400">
              {stats.totalOffers} Offer{stats.totalOffers > 1 ? "s" : ""} secured.
            </motion.h2>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.5 }} className="text-2xl mt-8 font-medium">Chapter 1 complete. 🚀</motion.p>
          </div>
        </Step>
      );
    }

    // 7. Transition to results hub
    list.push(
      <Step key="reveal" isLast>
        <div className="text-center space-y-8 max-w-lg mx-auto px-4">
          <motion.div initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", bounce: 0.4 }} className="text-8xl">📊</motion.div>
          <motion.h2 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="text-4xl md:text-5xl font-black">Your Full Breakdown</motion.h2>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }} className="text-lg text-muted-foreground">Badges, benchmarks, what-if scenarios, company grades, and more — all below.</motion.p>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2 }}>
            <Button size="lg" className="font-bold text-lg h-14 px-8" onClick={() => setShowResults(true)}>
              See My Full Results <ChevronDown className="w-5 h-5 ml-2" />
            </Button>
          </motion.div>
        </div>
      </Step>
    );

    return list;
  }, [stats]);

  const totalSteps = steps.length;
  const nextStep = () => setCurrentStep((p) => Math.min(p + 1, totalSteps - 1));
  const isLastCinematicStep = currentStep === totalSteps - 1;

  // Auto-save when hitting last cinematic step
  useEffect(() => {
    if (!stats || !isLastCinematicStep || savedId || saveWrapped.isPending) return;
    saveWrapped.mutate({ data: stats }, { onSuccess: (res) => setSavedId(res.id) });
  }, [isLastCinematicStep, stats, savedId, saveWrapped]);

  const captureCard = async (): Promise<string | null> => {
    if (!shareCardRef.current) return null;
    return toPng(shareCardRef.current, {
      cacheBust: true,
      pixelRatio: 2,
      backgroundColor: "#0a0a0a",
      width: 1200,
      height: 630,
      style: { transform: "none", transformOrigin: "unset", marginBottom: "0" },
    });
  };

  const downloadCard = async () => {
    try {
      const dataUrl = await captureCard();
      if (!dataUrl) return;
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `job-search-wrapped-${new Date().getFullYear()}.png`;
      a.click();
    } catch { /* ignore */ }
  };

  const copyImageCard = async () => {
    try {
      const dataUrl = await captureCard();
      if (!dataUrl) return;
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    } catch { /* ignore — clipboard API may not be available in all browsers */ }
  };

  // /api/share/:id serves OG meta tags to social crawlers then redirects to the SPA
  const shareUrl = savedId
    ? `${window.location.origin}/api/share/${savedId}`
    : window.location.origin;

  if (!stats) return null;

  // ── Cinematic mode ──
  if (!showResults) {
    return (
      <div className="min-h-[100dvh] bg-black text-white flex flex-col overflow-hidden">
        <div className="flex-1 flex items-center justify-center p-4 relative">
          {/* Progress bar */}
          <div className="absolute top-4 left-4 right-4 flex gap-1.5 z-50">
            {steps.map((_, i) => (
              <div key={i} className="h-1 flex-1 bg-white/20 rounded-full overflow-hidden">
                {i <= currentStep && (
                  <motion.div
                    initial={{ width: i === currentStep ? "0%" : "100%" }}
                    animate={{ width: "100%" }}
                    transition={{ duration: i === currentStep && !isLastCinematicStep ? 6 : 0 }}
                    onAnimationComplete={() => {
                      if (i === currentStep && !isLastCinematicStep) nextStep();
                    }}
                    className="h-full bg-primary"
                  />
                )}
              </div>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, scale: 0.95, filter: "blur(10px)" }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, scale: 1.05, filter: "blur(10px)" }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              className="w-full flex justify-center"
            >
              {steps[currentStep]}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    );
  }

  // ── Results Hub ──
  return (
    <div className="min-h-[100dvh] bg-background text-foreground">
      {/* Sticky header with Roast/Hype toggle */}
      <div className="sticky top-0 z-50 border-b border-border/50 bg-background/90 backdrop-blur-sm">
        <div className="container mx-auto px-4 h-14 flex items-center justify-between max-w-5xl">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Ghost className="w-5 h-5 text-primary" /> Your Wrapped
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground hidden sm:block">Tone:</span>
            <div className="flex rounded-full border border-border overflow-hidden text-sm">
              <button
                onClick={() => setMode("hype")}
                className={`flex items-center gap-1.5 px-3 py-1.5 transition-colors ${
                  mode === "hype" ? "bg-primary text-black font-bold" : "hover:bg-card text-muted-foreground"
                }`}
              >
                <Heart className="w-3.5 h-3.5" /> Hype
              </button>
              <button
                onClick={() => setMode("roast")}
                className={`flex items-center gap-1.5 px-3 py-1.5 transition-colors ${
                  mode === "roast" ? "bg-orange-500 text-black font-bold" : "hover:bg-card text-muted-foreground"
                }`}
              >
                <Zap className="w-3.5 h-3.5" /> Roast
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto max-w-5xl">
        {/* Hero stats */}
        <HeroStats stats={stats} />

        {/* Persona w/ toggle-aware copy */}
        <PersonaReveal stats={stats} mode={mode} />

        {/* Ghost section */}
        <GhostSection stats={stats} mode={mode} />

        {/* Timeline story */}
        <TimelineStory applicationsPerWeek={stats.applicationsPerWeek} moods={moods} totalOffers={stats.totalOffers} />

        {/* Badges */}
        <div className="border-t border-border/20">
          <BadgesSection stats={stats} />
        </div>

        {/* Industry Benchmark */}
        <div className="border-t border-border/20">
          <IndustryBenchmark stats={stats} />
        </div>

        {/* Company Tier List */}
        <div className="border-t border-border/20">
          <CompanyTierList companies={stats.companiesWithTier} />
        </div>

        {/* Red Flag Detector */}
        <div className="border-t border-border/20">
          <RedFlagDetector apps={applications} stats={stats} />
        </div>

        {/* What If Calculator */}
        <div className="border-t border-border/20">
          <WhatIfCalculator stats={stats} />
        </div>

        {/* Share Card */}
        <div className="border-t border-border/20">
          <ShareCard
            stats={stats}
            shareUrl={shareUrl}
            shareCardRef={shareCardRef}
            saveWrapped={saveWrapped}
            savedId={savedId}
            downloadCard={downloadCard}
            copyImageCard={copyImageCard}
          />
        </div>

        {/* Email Save */}
        <div className="border-t border-border/20">
          <EmailSavePrompt wrappedId={savedId} stats={stats} />
        </div>

        <div className="h-20" />
      </div>
    </div>
  );
}
