import { paginationQuerySchema } from "../../http/pagination.js";
import type { z } from "zod";
import type { PaginationQuery } from "../../http/pagination.js";
import type { AlertService } from "../alerts/alert-service.js";
import type { PackageChangeService } from "../approvals/package-change-service.js";

export const notificationQuerySchema = paginationQuerySchema.extend({
  alertsPage: paginationQuerySchema.shape.page.unwrap().optional(),
  approvalsPage: paginationQuerySchema.shape.page.unwrap().optional(),
});

export type NotificationQuery = z.infer<typeof notificationQuerySchema>;

export class NotificationInboxService {
  constructor(
    private readonly alertService: AlertService,
    private readonly packageChangeService: PackageChangeService,
  ) {}

  async listForUser(userId: string, query: PaginationQuery & Partial<NotificationQuery>) {
    const alertsQuery = { page: query.alertsPage ?? query.page, limit: query.limit };
    const approvalsQuery = { page: query.approvalsPage ?? query.page, limit: query.limit };
    const [alerts, approvals] = await Promise.all([
      this.alertService.listForUser(userId, alertsQuery),
      this.packageChangeService.listForUser(userId, approvalsQuery),
    ]);
    return { alerts, approvals };
  }
}
