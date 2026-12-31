import type { Request, Response } from "express";
import { readUserId } from "../../middleware/require-auth.js";
import type { FindingExplanationService } from "./finding-explanation-service.js";

export class FindingExplanationController {
  constructor(private readonly explanations: FindingExplanationService) {}

  explain = async (request: Request, response: Response): Promise<void> => {
    const explanation = await this.explanations.explain(
      String(request.params.findingId),
      readUserId(request),
    );
    response.json(explanation);
  };
}
