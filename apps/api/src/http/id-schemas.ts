import { z } from "zod";
import { ERROR_MESSAGES } from "../constants/index.js";

const uuid = z.string().uuid(ERROR_MESSAGES.IDENTIFIER_MUST_BE_UUID);

export const projectIdParamsSchema = z.object({ projectId: uuid });
export const projectUserParamsSchema = z.object({ projectId: uuid, userId: uuid });
export const findingIdParamsSchema = z.object({ findingId: uuid });
export const alertIdParamsSchema = z.object({ alertId: uuid });
export const approvalIdParamsSchema = z.object({ approvalId: uuid });
