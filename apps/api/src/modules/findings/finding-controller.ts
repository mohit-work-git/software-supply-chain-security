import type { Request, Response } from "express";
import { readUserId } from "../../middleware/require-auth.js";
import type { FindingInsightService } from "../ai/finding-insight-service.js";
import type { FindingService } from "./finding-service.js";

export class FindingController {
  constructor(
    private readonly findingService: FindingService,
    private readonly insightService: FindingInsightService,
  ) {}

  updateStatus = async (request: Request, response: Response): Promise<void> => {
    const finding = await this.findingService.updateStatus(
      String(request.params.findingId),
      readUserId(request),
      request.body.status,
    );
    response.json(finding);
  };

  explain = async (request: Request, response: Response): Promise<void> => {
    const explanation = await this.insightService.explain(
      String(request.params.findingId),
      readUserId(request),
    );
    response.json(explanation);
  };
}
