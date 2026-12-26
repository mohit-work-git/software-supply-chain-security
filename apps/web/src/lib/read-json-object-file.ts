import { MAX_JSON_FILE_BYTES } from "@/app/config/constants";
import { APP_VALIDATION } from "@/app/config/strings";

export class JsonFileError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "JsonFileError";
  }
}

export async function readJsonObjectFile(file: File): Promise<Record<string, unknown>> {
  if (file.size > MAX_JSON_FILE_BYTES) {
    throw new JsonFileError(APP_VALIDATION.FILE_TOO_LARGE);
  }

  const text = await file.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text) as unknown;
  } catch {
    throw new JsonFileError(APP_VALIDATION.FILE_INVALID_JSON);
  }

  if (!isJsonObject(parsed)) {
    throw new JsonFileError(APP_VALIDATION.FILE_NOT_OBJECT);
  }

  return parsed;
}

function isJsonObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
