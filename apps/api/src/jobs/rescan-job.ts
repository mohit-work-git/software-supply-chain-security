import cron from "node-cron";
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
    const hours = Math.max(1, Math.round(this.intervalHours));
    const expression = `0 */${hours} * * *`;

    cron.schedule(expression, () => {
      this.run().catch((error: unknown) => {
        logger.error({ err: error }, "Scheduled rescan failed");
      });
    });

    logger.info({ intervalHours: hours }, "Scheduled rescan started");
  }

  async run(): Promise<void> {
    const projects = await this.projects.listActive();

    for (const project of projects) {
      await this.scanService.scanProject(project.id, project.ownerId);
    }
  }
}
