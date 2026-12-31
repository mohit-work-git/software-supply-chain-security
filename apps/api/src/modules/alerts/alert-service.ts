import { AlertChannel } from "@sscs/shared";
import type { INotificationService } from "../../adapters/email/notification-service.js";
import { ERROR_MESSAGES, LOG_MESSAGES } from "../../constants/index.js";
import { ForbiddenError, NotFoundError } from "../../errors/app-error.js";
import {
  toPageSlice,
  toPaginated,
  type PaginationQuery,
} from "../../http/pagination.js";
import { logger } from "../../logger/logger.js";
import type { AlertRepository } from "../../repositories/alert-repository.js";
import type { AlertRecord } from "../../repositories/records.js";
import {
  ALERT_EMAIL,
  type AlertEmailKind,
  type VulnerabilityDigestItem,
} from "../dependencies/dependency-constants.js";

export type AlertTarget = {
  userId: string;
  email: string;
  findingId?: string;
  title: string;
  emailKind?: AlertEmailKind;
};

export class AlertService {
  constructor(
    private readonly alerts: AlertRepository,
    private readonly emailNotificationService: INotificationService,
  ) {}

  async notifyScanAdvisories(input: {
    userId: string;
    email: string;
    projectName: string;
    findings: Array<
      VulnerabilityDigestItem & { findingId: string; title: string }
    >;
  }): Promise<void> {
    if (input.findings.length === 0) {
      return;
    }

    for (const finding of input.findings) {
      await this.alerts.create({
        userId: input.userId,
        findingId: finding.findingId,
        channel: AlertChannel.IN_APP,
        title: finding.title,
      });
    }

    try {
      await this.emailNotificationService.send({
        toEmail: input.email,
        title: ALERT_EMAIL.advisoryDigestTitle(
          input.projectName,
          input.findings.length,
        ),
        body: ALERT_EMAIL.advisoryDigestBody(input.projectName, input.findings),
        html: ALERT_EMAIL.advisoryDigestHtml(input.projectName, input.findings),
      });
    } catch (error) {
      logger.error(
        { err: error, userId: input.userId },
        LOG_MESSAGES.ALERT_EMAIL_FAILED,
      );
    }
  }

  notifyUnresolved(target: AlertTarget): Promise<void> {
    return this.createAlerts(target);
  }

  notifyScanFailed(target: AlertTarget): Promise<void> {
    return this.createAlerts(target);
  }

  notifyUser(target: AlertTarget): Promise<void> {
    return this.createAlerts(target);
  }

  async listForUser(userId: string, query: PaginationQuery) {
    const page = await this.alerts.listForUser(userId, toPageSlice(query));
    return toPaginated(
      {
        items: page.items.map((alert) => this.toAlertDto(alert)),
        total: page.total,
      },
      query,
    );
  }

  async markRead(alertId: string, userId: string) {
    const alertLookup = await this.alerts.findById(alertId);
    if (!alertLookup.found) {
      throw new NotFoundError(ERROR_MESSAGES.ALERT_NOT_FOUND);
    }

    const alert = alertLookup.record;
    if (alert.userId !== userId) {
      throw new ForbiddenError(ERROR_MESSAGES.ALERT_OWNER_ONLY);
    }

    const updated = await this.alerts.markRead(
      alertId,
      alert.readAt ?? new Date(),
    );
    return this.toAlertDto(updated);
  }

  private async createAlerts(target: AlertTarget): Promise<void> {
    await this.alerts.create({
      userId: target.userId,
      findingId: target.findingId,
      channel: AlertChannel.IN_APP,
      title: target.title,
    });

    try {
      const emailKind = target.emailKind ?? "general";
      await this.emailNotificationService.send({
        toEmail: target.email,
        title: target.title,
        body: ALERT_EMAIL.body(target.title, emailKind),
        html: ALERT_EMAIL.html(target.title, emailKind),
      });
    } catch (error) {
      logger.error(
        { err: error, userId: target.userId },
        LOG_MESSAGES.ALERT_EMAIL_FAILED,
      );
    }
  }

  private toAlertDto(alert: AlertRecord) {
    return {
      id: alert.id,
      findingId: alert.findingId,
      channel: alert.channel,
      title: alert.title,
      createdAt: alert.createdAt.toISOString(),
      readAt: alert.readAt?.toISOString() ?? null,
    };
  }
}
