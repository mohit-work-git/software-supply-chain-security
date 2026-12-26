import type { Request, Response } from "express";
import { readPaginationQuery } from "../../http/pagination.js";
import { readUserId } from "../../middleware/require-auth.js";
import type { NotificationInboxService } from "./notification-service.js";

export class NotificationController {
  constructor(private readonly notificationService: NotificationInboxService) {}

  list = async (request: Request, response: Response): Promise<void> => {
    response.json(
      await this.notificationService.listForUser(
        readUserId(request),
        readPaginationQuery(response.locals.validatedQuery),
      ),
    );
  };
}
