import { pgTable, text, integer, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const wrappedSessionsTable = pgTable("wrapped_sessions", {
  id: text("id").primaryKey(),
  totalApplications: integer("total_applications").notNull(),
  totalInterviews: integer("total_interviews").notNull(),
  totalOffers: integer("total_offers").notNull(),
  totalGhosts: integer("total_ghosts").notNull(),
  totalRejections: integer("total_rejections").notNull(),
  peakWeek: text("peak_week"),
  peakWeekCount: integer("peak_week_count"),
  persona: text("persona").notNull(),
  applicationsPerWeek: jsonb("applications_per_week").notNull().$type<Array<{ week: string; count: number }>>(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertWrappedSessionSchema = createInsertSchema(wrappedSessionsTable).omit({ createdAt: true });
export type InsertWrappedSession = z.infer<typeof insertWrappedSessionSchema>;
export type WrappedSessionRow = typeof wrappedSessionsTable.$inferSelect;
