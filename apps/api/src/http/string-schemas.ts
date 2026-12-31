import { z } from "zod";
import { ERROR_MESSAGES } from "../constants/index.js";

const NULL_BYTE = "\u0000";

export function postgresSafeString(schema: z.ZodString = z.string()) {
  return schema.refine((value) => !value.includes(NULL_BYTE), ERROR_MESSAGES.NULL_BYTE_NOT_ALLOWED);
}
