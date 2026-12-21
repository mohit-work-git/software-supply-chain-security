import type { Request, Response } from "express";
import { readUserId } from "../../middleware/require-auth.js";
import type { NotificationService } from "./notification-service.js";

export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  list = async (request: Request, response: Response): Promise<void> => {
    response.json(await this.notificationService.listForUser(readUserId(request)));
  };
}
