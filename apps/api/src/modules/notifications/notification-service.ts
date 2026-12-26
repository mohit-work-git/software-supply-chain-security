import type { AlertService } from "../alerts/alert-service.js";
import type { PackageChangeService } from "../approvals/package-change-service.js";

export class NotificationInboxService {
  constructor(
    private readonly alertService: AlertService,
    private readonly packageChangeService: PackageChangeService,
  ) {}

  async listForUser(userId: string) {
    const [alerts, approvals] = await Promise.all([
      this.alertService.listForUser(userId),
      this.packageChangeService.listForUser(userId),
    ]);
    return { alerts, approvals };
  }
}
