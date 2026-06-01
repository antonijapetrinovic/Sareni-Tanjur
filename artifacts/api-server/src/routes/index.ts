import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import lunchesRouter from "./lunches.js";
import suggestionsRouter from "./suggestions.js";
import adminRouter from "./admin.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/lunches", lunchesRouter);
router.use("/suggestions", suggestionsRouter);
router.use("/admin", adminRouter);

export default router;
