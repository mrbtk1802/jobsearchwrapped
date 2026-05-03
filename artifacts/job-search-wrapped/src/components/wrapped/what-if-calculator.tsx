import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { WrappedStats } from "@/lib/stats";

function AnimatedNumber({ value }: { value: number | string }) {
  return (
    <AnimatePresence mode="wait">
      <motion.span
        key={String(value)}
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 8 }}
        transition={{ duration: 0.2 }}
        className="inline-block"
      >
        {value}
      </motion.span>
    </AnimatePresence>
  );
}

function SliderCard({
  title,
  value,
  min,
  max,
  onChange,
  before,
  after,
  beforeLabel,
  afterLabel,
}: {
  title: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  before: string | number;
  after: string | number;
  beforeLabel: string;
  afterLabel: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="rounded-2xl border border-border bg-card/50 p-6 space-y-5"
    >
      <div className="text-sm font-semibold leading-snug text-foreground">{title}</div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-primary h-1.5"
      />
      <div className="flex items-center justify-between gap-2">
        <div className="text-center flex-1">
          <div className="text-muted-foreground text-2xl font-black">
            <AnimatedNumber value={before} />
          </div>
          <div className="text-xs text-muted-foreground mt-1">{beforeLabel}</div>
        </div>
        <div className="text-muted-foreground/40 text-xl">→</div>
        <div className="text-center flex-1">
          <div className="text-primary text-2xl font-black">
            <AnimatedNumber value={after} />
          </div>
          <div className="text-xs text-muted-foreground mt-1">{afterLabel}</div>
        </div>
      </div>
    </motion.div>
  );
}

export function WhatIfCalculator({ stats }: { stats: WrappedStats }) {
  const [extraAppsPerWeek, setExtraAppsPerWeek] = useState(3);
  const [responseBoost, setResponseBoost] = useState(5);
  const [weeksEarlier, setWeeksEarlier] = useState(2);

  const interviewRate = stats.totalApplications > 0 ? stats.totalInterviews / stats.totalApplications : 0.1;
  const weeksSearched = Math.max(1, stats.applicationsPerWeek.length);

  const extraApps = extraAppsPerWeek * weeksSearched;
  const projectedInterviews = Math.round(extraApps * interviewRate);
  const boostedResponseRate = Math.min(100, stats.responseRate + responseBoost);
  const extraAppsFromEarlier = Math.round(stats.avgAppsPerWeek * weeksEarlier);
  const extraInterviewsFromEarlier = Math.round(extraAppsFromEarlier * interviewRate);

  const weakestStat =
    stats.responseRate < 10 ? "response_rate" :
    stats.avgAppsPerWeek < 2 ? "volume" :
    stats.ghostRate > 60 ? "ghosting" : "response_rate";

  const tips: Record<string, string> = {
    response_rate: "Try personalizing your first line. Generic openers get ignored by screeners.",
    volume: "Consistency beats intensity. 3 apps/day beats 20 on Sunday.",
    ghosting: "Follow up once after 7 days. 30% of ghosted apps get rescued by a single email.",
  };

  return (
    <section className="py-12 px-4">
      <motion.h2
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="text-3xl font-black mb-1"
      >
        What If...
      </motion.h2>
      <p className="text-muted-foreground text-sm mb-8">
        Small changes compound fast. Here's what your data says.
      </p>

      <div className="grid md:grid-cols-3 gap-5 max-w-4xl">
        <SliderCard
          title={`What if you applied ${extraAppsPerWeek} more times per week?`}
          value={extraAppsPerWeek}
          min={1}
          max={10}
          onChange={setExtraAppsPerWeek}
          before={stats.totalInterviews}
          after={stats.totalInterviews + projectedInterviews}
          beforeLabel="current interviews"
          afterLabel="projected interviews"
        />
        <SliderCard
          title={`What if your response rate increased by ${responseBoost}%?`}
          value={responseBoost}
          min={1}
          max={20}
          onChange={setResponseBoost}
          before={`${stats.responseRate}%`}
          after={`${boostedResponseRate}%`}
          beforeLabel="current rate"
          afterLabel="projected rate"
        />
        <SliderCard
          title={`What if you started ${weeksEarlier} weeks earlier?`}
          value={weeksEarlier}
          min={1}
          max={8}
          onChange={setWeeksEarlier}
          before={stats.totalApplications}
          after={stats.totalApplications + extraAppsFromEarlier}
          beforeLabel="total apps"
          afterLabel={`+${extraInterviewsFromEarlier} more interviews`}
        />
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        className="mt-8 max-w-2xl p-4 rounded-xl bg-primary/5 border border-primary/20 text-sm"
      >
        <span className="font-bold text-primary">🎯 Your biggest lever: </span>
        {tips[weakestStat]}
      </motion.div>
    </section>
  );
}
