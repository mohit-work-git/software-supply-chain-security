import type { Request, Response } from "express";
import { readUserId } from "../../middleware/require-auth.js";
import type { FindingService } from "./finding-service.js";

export class FindingController {
  constructor(private readonly findingService: FindingService) {}

  updateStatus = async (request: Request, response: Response): Promise<void> => {
    const finding = await this.findingService.updateStatus(
      String(request.params.findingId),
      readUserId(request),
      request.body.status,
    );
    response.json(finding);
  };
}
