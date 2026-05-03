import { useRef } from "react";
import { motion } from "framer-motion";
import type { WeeklyCount } from "@/lib/stats";
import type { MoodEntry } from "@/hooks/use-mood";

const MOOD_EMOJIS: Record<number, string> = { 1: "😭", 2: "😤", 3: "😐", 4: "💪", 5: "🚀" };

function getChapterTitle(count: number, isLast: boolean, hasOffer: boolean): string {
  if (isLast && hasOffer) return "The Moment 🏆";
  if (isLast) return "To Be Continued... 🚀";
  if (hasOffer) return "The Offer 🎉";
  if (count >= 10) return "The Grind 🌊";
  if (count >= 7) return "Locked In 🔒";
  if (count >= 4) return "Full Throttle ⚡";
  if (count >= 2) return "Keeping Pace 📈";
  if (count === 1) return "Recharging 🔋";
  return "Quiet Week 😶";
}

export function TimelineStory({
  applicationsPerWeek,
  moods,
  totalOffers,
}: {
  applicationsPerWeek: WeeklyCount[];
  moods: MoodEntry[];
  totalOffers: number;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  if (applicationsPerWeek.length === 0) return null;

  const moodByWeek: Record<string, number> = {};
  for (const m of moods) moodByWeek[m.week] = m.mood;

  return (
    <section className="py-12">
      <div className="px-4 mb-6">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-3xl font-black mb-1"
        >
          Your Journey
        </motion.h2>
        <p className="text-muted-foreground text-sm">Chapter by chapter, week by week. This is the story you lived.</p>
      </div>

      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-4 px-4"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {applicationsPerWeek.map((week, i) => {
          const isLast = i === applicationsPerWeek.length - 1;
          const hasOffer = isLast && totalOffers > 0;
          const title = getChapterTitle(week.count, isLast, hasOffer);
          const mood = moodByWeek[week.week];
          const weekDate = new Date(week.week);

          return (
            <motion.div
              key={week.week}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ delay: Math.min(i * 0.06, 0.4) }}
              className={`snap-start shrink-0 w-52 rounded-2xl border p-5 flex flex-col gap-3 cursor-default ${
                isLast && totalOffers > 0
                  ? "border-yellow-400/40 bg-yellow-400/5"
                  : isLast
                  ? "border-primary/40 bg-primary/5"
                  : "border-border bg-card/50"
              }`}
            >
              <div className="text-xs text-muted-foreground font-medium">
                Week {i + 1} ·{" "}
                {weekDate.toLocaleDateString(undefined, { month: "short", day: "numeric" })}
              </div>
              <div
                className={`font-black text-base leading-tight ${
                  isLast && totalOffers > 0 ? "text-yellow-400" : isLast ? "text-primary" : "text-foreground"
                }`}
              >
                {title}
              </div>
              <div className="flex items-end justify-between mt-auto">
                <div>
                  <div className="text-3xl font-black">{week.count}</div>
                  <div className="text-xs text-muted-foreground">applications</div>
                </div>
                {mood && (
                  <div className="text-3xl" title={`Mood: ${MOOD_EMOJIS[mood]}`}>
                    {MOOD_EMOJIS[mood]}
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
