import type { Request, Response } from "express";
import { readUserId } from "../../middleware/require-auth.js";
import type { PackageChangeService } from "./package-change-service.js";

export class ApprovalController {
  constructor(private readonly packageChangeService: PackageChangeService) {}

  approve = async (request: Request, response: Response): Promise<void> => {
    const result = await this.packageChangeService.approve(
      String(request.params.approvalId),
      readUserId(request),
    );
    response.json(result);
  };

  reject = async (request: Request, response: Response): Promise<void> => {
    const approval = await this.packageChangeService.reject(
      String(request.params.approvalId),
      readUserId(request),
    );
    response.json(approval);
  };
}
