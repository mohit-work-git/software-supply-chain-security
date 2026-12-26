import type { Request, Response } from "express";
import { readPaginationQuery } from "../../http/pagination.js";
import { readUserId } from "../../middleware/require-auth.js";
import type { AlertService } from "./alert-service.js";

export class AlertController {
  constructor(private readonly alertService: AlertService) {}

  list = async (request: Request, response: Response): Promise<void> => {
    response.json(
      await this.alertService.listForUser(
        readUserId(request),
        readPaginationQuery(response.locals.validatedQuery),
      ),
    );
  };

  markRead = async (request: Request, response: Response): Promise<void> => {
    const alert = await this.alertService.markRead(
      String(request.params.alertId),
      readUserId(request),
    );
    response.json(alert);
  };
}
