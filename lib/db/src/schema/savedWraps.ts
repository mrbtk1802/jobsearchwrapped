import { pgTable, text, boolean, timestamp, integer, jsonb, serial } from "drizzle-orm/pg-core";

export const savedWraps = pgTable("saved_wraps", {
  id: serial("id").primaryKey(),
  email: text("email").notNull(),
  wrappedSessionId: text("wrapped_session_id").notNull(),
  optedIntoLeaderboard: boolean("opted_into_leaderboard").notNull().default(false),
  digestOptIn: boolean("digest_opt_in").notNull().default(false),
  persona: text("persona"),
  totalApplications: integer("total_applications"),
  responseRate: integer("response_rate"),
  interviewRate: integer("interview_rate"),
  ghostRate: integer("ghost_rate"),
  daysSearching: integer("days_searching"),
  maxStreak: integer("max_streak"),
  peakWeekCount: integer("peak_week_count"),
  inferredIndustry: text("inferred_industry"),
  totalOffers: integer("total_offers"),
  leaderboardStats: jsonb("leaderboard_stats"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  magicLinkToken: text("magic_link_token"),
  magicLinkExpiresAt: timestamp("magic_link_expires_at"),
  unsubscribeToken: text("unsubscribe_token"),
  unsubscribedAt: timestamp("unsubscribed_at"),
  lastDigestSentAt: timestamp("last_digest_sent_at"),
});

export type SavedWrap = typeof savedWraps.$inferSelect;
export type NewSavedWrap = typeof savedWraps.$inferInsert;
