import { motion } from "framer-motion";
import { BENCHMARKS } from "@/lib/benchmarks";
import type { WrappedStats } from "@/lib/stats";

function BarComparison({
  label,
  userVal,
  benchmarkVal,
  unit = "%",
  lowerIsBetter = false,
}: {
  label: string;
  userVal: number;
  benchmarkVal: number;
  unit?: string;
  lowerIsBetter?: boolean;
}) {
  const isBetter = lowerIsBetter ? userVal <= benchmarkVal : userVal >= benchmarkVal;
  const max = Math.max(userVal, benchmarkVal, 1) * 1.4;
  const userPct = Math.min(100, (userVal / max) * 100);
  const benchPct = Math.min(100, (benchmarkVal / max) * 100);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm flex-wrap gap-1">
        <span className="text-muted-foreground">{label}</span>
        <span className={`font-bold text-xs px-2 py-0.5 rounded-full ${isBetter ? "bg-primary/10 text-primary" : "bg-orange-400/10 text-orange-400"}`}>
          {isBetter ? "Above average ✓" : "Below average"}
        </span>
      </div>
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground w-14 text-right shrink-0">You</span>
          <div className="flex-1 h-2.5 bg-card rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              whileInView={{ width: `${userPct}%` }}
              viewport={{ once: true }}
              transition={{ duration: 1, ease: "easeOut" }}
              className={`h-full rounded-full ${isBetter ? "bg-primary" : "bg-orange-400"}`}
            />
          </div>
          <span className="text-xs font-bold w-16 shrink-0">{userVal}{unit}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground w-14 text-right shrink-0">Avg</span>
          <div className="flex-1 h-2.5 bg-card rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              whileInView={{ width: `${benchPct}%` }}
              viewport={{ once: true }}
              transition={{ duration: 1, ease: "easeOut", delay: 0.2 }}
              className="h-full bg-white/20 rounded-full"
            />
          </div>
          <span className="text-xs text-muted-foreground w-16 shrink-0">{benchmarkVal}{unit}</span>
        </div>
      </div>
    </div>
  );
}

export function IndustryBenchmark({ stats }: { stats: WrappedStats }) {
  const bench = BENCHMARKS[stats.inferredIndustry] ?? BENCHMARKS["Software Engineering"];
  const interviewRate = stats.totalApplications > 0
    ? Math.round((stats.totalInterviews / stats.totalApplications) * 100)
    : 0;

  const betterThanPct = Math.min(
    95,
    Math.max(
      5,
      stats.responseRate > bench.avgResponseRate
        ? 50 + Math.round(((stats.responseRate - bench.avgResponseRate) / bench.avgResponseRate) * 30)
        : Math.max(5, 50 - Math.round(((bench.avgResponseRate - stats.responseRate) / bench.avgResponseRate) * 30))
    )
  );

  return (
    <section className="py-12 px-4">
      <motion.h2
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="text-3xl font-black mb-1"
      >
        Industry Benchmark
      </motion.h2>
      <p className="text-muted-foreground text-sm mb-1">
        How you stack up against other{" "}
        <span className="text-foreground font-semibold">{stats.inferredIndustry}</span> job seekers.
      </p>
      <p className="text-xs text-muted-foreground italic mb-8">Based on aggregated Job Search Wrapped data</p>

      {stats.responseRate >= bench.avgResponseRate && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="mb-8 p-4 rounded-xl bg-primary/10 border border-primary/20 text-sm font-medium"
        >
          ⚡ Your {stats.responseRate}% response rate is better than ~{betterThanPct}% of job seekers in {stats.inferredIndustry}
        </motion.div>
      )}

      <div className="space-y-7 max-w-2xl">
        <BarComparison label="Response Rate" userVal={stats.responseRate} benchmarkVal={bench.avgResponseRate} />
        <BarComparison label="Interview Rate" userVal={interviewRate} benchmarkVal={bench.avgInterviewRate} />
        <BarComparison label="Avg Apps / Week" userVal={stats.avgAppsPerWeek} benchmarkVal={bench.avgAppsPerWeek} unit="" />
        {stats.daysToFirstInterview !== null && (
          <BarComparison
            label="Days to First Interview"
            userVal={stats.daysToFirstInterview}
            benchmarkVal={bench.avgDaysToFirstInterview}
            unit=" days"
            lowerIsBetter
          />
        )}
      </div>

      {stats.responseRate < bench.avgResponseRate && (
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="mt-8 max-w-2xl p-4 rounded-xl bg-card border border-border text-sm"
        >
          <span className="font-bold text-primary">💡 Tip: </span>
          {bench.tipWhenBelowAvg}
        </motion.div>
      )}
    </section>
  );
}
