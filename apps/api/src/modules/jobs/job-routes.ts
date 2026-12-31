import { Router } from "express";
import { JOB_ROUTES } from "../../constants/index.js";
import { asyncHandler } from "../../http/async-handler.js";
import type { JobController } from "./job-controller.js";

export function createJobRouter(controller: JobController) {
  const router = Router();
  const rescan = asyncHandler(controller.rescan);
  // Vercel Cron invokes scheduled jobs with GET.
  router.get(JOB_ROUTES.RESCAN, rescan);
  router.post(JOB_ROUTES.RESCAN, rescan);
  return router;
}
