import type { Request, Response } from "express";
import { readUserId } from "../../middleware/require-auth.js";
import type { FindingInsightService } from "./finding-insight-service.js";

export class AiController {
  constructor(private readonly insightService: FindingInsightService) {}

  query = async (request: Request, response: Response): Promise<void> => {
    const result = await this.insightService.answerInventory(
      readUserId(request),
      request.body.question,
    );
    response.json(result);
  };
}
