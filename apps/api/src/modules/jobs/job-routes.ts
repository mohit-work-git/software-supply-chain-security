import { Router } from "express";
import { JOB_ROUTES } from "../../constants/index.js";
import { asyncHandler } from "../../http/async-handler.js";
import type { JobController } from "./job-controller.js";

export function createJobRouter(controller: JobController) {
  const router = Router();
  router.get(JOB_ROUTES.RESCAN, asyncHandler(controller.rescan));
  return router;
}
