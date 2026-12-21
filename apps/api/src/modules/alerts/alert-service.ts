import { AlertChannel } from "@sscs/shared";
import type { INotificationService } from "../../adapters/email/notification-service.js";
import { ForbiddenError, NotFoundError } from "../../errors/app-error.js";
import { logger } from "../../logger/logger.js";
import type { AlertRepository } from "../../repositories/alert-repository.js";
import type { AlertRecord } from "../../repositories/records.js";

type AlertTarget = {
  userId: string;
  email: string;
  findingId?: string;
  title: string;
};

export class AlertService {
  constructor(
    private readonly alerts: AlertRepository,
    private readonly emailNotificationService: INotificationService,
  ) {}

  async notifyNewAdvisory(target: AlertTarget): Promise<void> {
    await this.createAlerts(target);
  }

  async notifyUnresolved(target: AlertTarget): Promise<void> {
    await this.createAlerts(target);
  }

  async notifyScanFailed(target: AlertTarget): Promise<void> {
    await this.createAlerts(target);
  }

  async notifyUser(target: AlertTarget): Promise<void> {
    await this.createAlerts(target);
  }

  async listForUser(userId: string) {
    const alerts = await this.alerts.listForUser(userId);
    return alerts.map((alert) => this.toAlertDto(alert));
  }

  async markRead(alertId: string, userId: string) {
    const alertLookup = await this.alerts.findById(alertId);

    if (!alertLookup.found) {
      throw new NotFoundError("Alert not found");
    }

    const alert = alertLookup.record;
    if (alert.userId !== userId) {
      throw new ForbiddenError("Only the alert owner can mark it read");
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

    await this.alerts.create({
      userId: target.userId,
      findingId: target.findingId,
      channel: AlertChannel.EMAIL,
      title: target.title,
    });

    try {
      await this.emailNotificationService.send({
        toEmail: target.email,
        title: target.title,
        body: `${target.title}\n\nOpen the app to review this notification.`,
      });
    } catch (error) {
      logger.error({ err: error, userId: target.userId }, "Email notification failed");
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
