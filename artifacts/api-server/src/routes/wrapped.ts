import { Router, type IRouter } from "express";
import { db, wrappedSessionsTable } from "@workspace/db";
import { SaveWrappedBody, GetWrappedParams } from "@workspace/api-zod";
import { eq } from "drizzle-orm";
import { randomUUID } from "crypto";

const router: IRouter = Router();

router.post("/wrapped", async (req, res): Promise<void> => {
  const parsed = SaveWrappedBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const id = randomUUID();

  const [session] = await db
    .insert(wrappedSessionsTable)
    .values({
      id,
      totalApplications: parsed.data.totalApplications,
      totalInterviews: parsed.data.totalInterviews,
      totalOffers: parsed.data.totalOffers,
      totalGhosts: parsed.data.totalGhosts,
      totalRejections: parsed.data.totalRejections,
      peakWeek: parsed.data.peakWeek ?? null,
      peakWeekCount: parsed.data.peakWeekCount ?? null,
      persona: parsed.data.persona,
      applicationsPerWeek: parsed.data.applicationsPerWeek,
    })
    .returning();

  res.status(201).json({
    id: session.id,
    totalApplications: session.totalApplications,
    totalInterviews: session.totalInterviews,
    totalOffers: session.totalOffers,
    totalGhosts: session.totalGhosts,
    totalRejections: session.totalRejections,
    peakWeek: session.peakWeek,
    peakWeekCount: session.peakWeekCount,
    persona: session.persona,
    applicationsPerWeek: session.applicationsPerWeek,
    createdAt: session.createdAt,
  });
});

router.get("/wrapped/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetWrappedParams.safeParse({ id: rawId });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [session] = await db
    .select()
    .from(wrappedSessionsTable)
    .where(eq(wrappedSessionsTable.id, params.data.id));

  if (!session) {
    res.status(404).json({ error: "Wrapped session not found" });
    return;
  }

  res.json({
    id: session.id,
    totalApplications: session.totalApplications,
    totalInterviews: session.totalInterviews,
    totalOffers: session.totalOffers,
    totalGhosts: session.totalGhosts,
    totalRejections: session.totalRejections,
    peakWeek: session.peakWeek,
    peakWeekCount: session.peakWeekCount,
    persona: session.persona,
    applicationsPerWeek: session.applicationsPerWeek,
    createdAt: session.createdAt,
  });
});

export default router;
