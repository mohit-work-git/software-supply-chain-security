import type { PaginationQuery } from "../../http/pagination.js";
import type { AlertService } from "../alerts/alert-service.js";
import type { PackageChangeService } from "../approvals/package-change-service.js";

export class NotificationInboxService {
  constructor(
    private readonly alertService: AlertService,
    private readonly packageChangeService: PackageChangeService,
  ) {}

  async listForUser(userId: string, query: PaginationQuery) {
    const [alerts, approvals] = await Promise.all([
      this.alertService.listForUser(userId, query),
      this.packageChangeService.listForUser(userId, query),
    ]);
    return { alerts, approvals };
  }
}
