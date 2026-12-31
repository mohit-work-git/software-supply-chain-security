import type { Request, Response } from "express";
import { notificationQuerySchema } from "./notification-service.js";
import { readUserId } from "../../middleware/require-auth.js";
import type { NotificationInboxService } from "./notification-service.js";

export class NotificationController {
  constructor(private readonly notificationService: NotificationInboxService) {}

  list = async (request: Request, response: Response): Promise<void> => {
    response.json(
      await this.notificationService.listForUser(
        readUserId(request),
        notificationQuerySchema.parse(response.locals.validatedQuery ?? {}),
      ),
    );
  };
}
