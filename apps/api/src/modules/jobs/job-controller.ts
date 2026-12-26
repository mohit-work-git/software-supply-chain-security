import type { Request, Response } from "express";
import { ERROR_MESSAGES, HTTP_HEADERS, JOB_STATUS } from "../../constants/index.js";
import { UnauthorizedError } from "../../errors/app-error.js";
import { isCronAuthorized } from "../../jobs/cron-auth.js";
import type { RescanJob } from "../../jobs/rescan-job.js";

export class JobController {
  constructor(
    private readonly rescanJob: RescanJob,
    private readonly cronSecret: string,
  ) {}

  rescan = async (request: Request, response: Response): Promise<void> => {
    if (!isCronAuthorized(request.header(HTTP_HEADERS.AUTHORIZATION), this.cronSecret)) {
      throw new UnauthorizedError(ERROR_MESSAGES.CRON_SECRET_REQUIRED);
    }

    await this.rescanJob.run();
    response.json({ status: JOB_STATUS.OK });
  };
}
