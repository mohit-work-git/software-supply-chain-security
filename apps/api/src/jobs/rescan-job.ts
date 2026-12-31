import cron from "node-cron";
import { LOG_MESSAGES, MIN_RESCAN_INTERVAL_HOURS } from "../constants/index.js";
import { logger } from "../logger/logger.js";
import type { VulnerabilityScanService } from "../modules/scans/scan-service.js";
import type { ProjectRepository } from "../repositories/project-repository.js";

export class RescanJob {
  constructor(
    private readonly projects: ProjectRepository,
    private readonly scanService: VulnerabilityScanService,
    private readonly intervalHours: number,
  ) {}

  start(): void {
    const hours = Math.max(MIN_RESCAN_INTERVAL_HOURS, Math.round(this.intervalHours));
    const expression = `0 */${hours} * * *`;

    cron.schedule(expression, () => {
      this.run().catch((error: unknown) => {
        logger.error({ err: error }, LOG_MESSAGES.RESCAN_FAILED);
      });
    });

    logger.info({ intervalHours: hours }, LOG_MESSAGES.RESCAN_STARTED);
  }

  async run(): Promise<void> {
    const projects = await this.projects.listActive();
    for (const project of projects) {
      try {
        await this.scanService.scanProject(project.id, project.ownerId);
      } catch (error) {
        logger.error({ err: error, projectId: project.id }, LOG_MESSAGES.RESCAN_FAILED);
      }
    }
  }
}
