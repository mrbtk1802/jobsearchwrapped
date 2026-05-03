import { useState, useCallback } from "react";

export type MoodLevel = 1 | 2 | 3 | 4 | 5;

export interface MoodEntry {
  week: string;
  mood: MoodLevel;
  timestamp: number;
}

function getWeekStr(date = new Date()): string {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - d.getDay());
  return d.toISOString().split("T")[0];
}

export function useMood() {
  const [moods, setMoods] = useState<MoodEntry[]>(() => {
    try {
      const s = localStorage.getItem("jsw_moods");
      return s ? JSON.parse(s) : [];
    } catch {
      return [];
    }
  });

  const thisWeek = getWeekStr();
  const hasThisWeekMood = moods.some((m) => m.week === thisWeek);

  const addMood = useCallback(
    (mood: MoodLevel) => {
      setMoods((prev) => {
        const updated = prev.filter((m) => m.week !== thisWeek);
        const next = [...updated, { week: thisWeek, mood, timestamp: Date.now() }];
        localStorage.setItem("jsw_moods", JSON.stringify(next));
        return next;
      });
    },
    [thisWeek]
  );

  return { moods, addMood, hasThisWeekMood, thisWeek };
}
