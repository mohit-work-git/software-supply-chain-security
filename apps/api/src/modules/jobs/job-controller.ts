import type { Request, Response } from "express";
import { UnauthorizedError } from "../../errors/app-error.js";
import { isCronAuthorized } from "../../jobs/cron-auth.js";
import type { RescanJob } from "../../jobs/rescan-job.js";

export class JobController {
  constructor(
    private readonly rescanJob: RescanJob,
    private readonly cronSecret: string,
  ) {}

  rescan = async (request: Request, response: Response): Promise<void> => {
    if (!isCronAuthorized(request.header("authorization"), this.cronSecret)) {
      throw new UnauthorizedError("Cron secret required");
    }

    await this.rescanJob.run();
    response.json({ status: "ok" });
  };
}
