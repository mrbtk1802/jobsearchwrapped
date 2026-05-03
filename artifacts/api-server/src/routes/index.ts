import { Router, type IRouter } from "express";
import healthRouter from "./health";
import waitlistRouter from "./waitlist";
import wrappedRouter from "./wrapped";
import statsRouter from "./stats";
import leaderboardRouter from "./leaderboard";
import emailRouter from "./email";
import shareRouter from "./share";
import digestRouter from "./digest";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(waitlistRouter);
router.use(wrappedRouter);
router.use(statsRouter);
router.use(leaderboardRouter);
router.use(emailRouter);
router.use(shareRouter);
router.use(digestRouter);
router.use(adminRouter);

export default router;
