import { Router } from "express";
import { asyncHandler } from "../../http/async-handler.js";
import type { JobController } from "./job-controller.js";

export function createJobRouter(controller: JobController) {
  const router = Router();

  router.get("/rescan", asyncHandler(controller.rescan));

  return router;
}
