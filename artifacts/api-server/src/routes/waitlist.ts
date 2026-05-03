import { Router, type IRouter } from "express";
import { db, waitlistTable } from "@workspace/db";
import { JoinWaitlistBody } from "@workspace/api-zod";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.post("/waitlist", async (req, res): Promise<void> => {
  const parsed = JoinWaitlistBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const existing = await db
    .select()
    .from(waitlistTable)
    .where(eq(waitlistTable.email, parsed.data.email));

  if (existing.length > 0) {
    res.status(409).json({ error: "Email already on waitlist" });
    return;
  }

  const [entry] = await db
    .insert(waitlistTable)
    .values({ email: parsed.data.email })
    .returning();

  res.status(201).json({
    id: entry.id,
    email: entry.email,
    createdAt: entry.createdAt,
  });
});

export default router;
