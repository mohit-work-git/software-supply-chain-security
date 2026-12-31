import { z } from "zod";
import { env } from "@/app/config/env";
import { SESSION_EXPIRED_EVENT } from "@/app/config/constants";
import { ERROR_STRINGS } from "@/app/config/strings";
import { sessionStore } from "@/features/authentication/services/session-store";
import { API_ERROR_CODES, ApiError } from "./api-error";

const errorEnvelopeSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});

export type ApiRequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  authenticate?: boolean;
  signal?: AbortSignal;
  timeoutMs?: number;
};

export async function apiRequest<T>(
  path: string,
  schema: z.ZodType<T>,
  options: ApiRequestOptions = {},
): Promise<T> {
  const response = await sendRequest(path, options);
  const payload = await readPayload(response);

  if (!response.ok) {
    throw toApiError(response.status, payload, options.authenticate !== false);
  }

  return parseSuccess(schema, payload);
}

export async function apiRequestEmpty(
  path: string,
  options: ApiRequestOptions = {},
): Promise<void> {
  const response = await sendRequest(path, options);

  if (response.status === 204) {
    return;
  }

  const payload = await readPayload(response);

  if (!response.ok) {
    throw toApiError(response.status, payload, options.authenticate !== false);
  }
}

async function sendRequest(path: string, options: ApiRequestOptions): Promise<Response> {
  const timeoutSignal = AbortSignal.timeout(options.timeoutMs ?? env.apiTimeoutMs);
  const signal = options.signal
    ? AbortSignal.any([options.signal, timeoutSignal])
    : timeoutSignal;

  try {
    return await fetch(`${env.apiBaseUrl}${path}`, {
      method: options.method ?? "GET",
      headers: buildHeaders(options),
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal,
    });
  } catch (error) {
    throw toTransportError(error);
  }
}

function buildHeaders(options: ApiRequestOptions): Headers {
  const headers = new Headers({ Accept: "application/json" });

  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  if (options.authenticate === false) {
    return headers;
  }

  const token = sessionStore.getToken();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  return headers;
}

async function readPayload(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return undefined;
  }

  const text = await response.text();
  if (!text) {
    return undefined;
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    if (!response.ok) {
      return undefined;
    }

    throw new ApiError(
      ERROR_STRINGS.unexpectedResponse,
      response.status,
      API_ERROR_CODES.UNEXPECTED_RESPONSE,
    );
  }
}

function parseSuccess<T>(schema: z.ZodType<T>, payload: unknown): T {
  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiError(
      ERROR_STRINGS.unexpectedResponse,
      500,
      API_ERROR_CODES.UNEXPECTED_RESPONSE,
    );
  }
  return parsed.data;
}

function toApiError(
  status: number,
  payload: unknown,
  isAuthenticatedRequest: boolean,
): ApiError {
  const parsed = errorEnvelopeSchema.safeParse(payload);
  const code = parsed.success
    ? parsed.data.error.code
    : status >= 500
      ? API_ERROR_CODES.SERVICE_UNAVAILABLE
      : API_ERROR_CODES.UNEXPECTED_RESPONSE;
  const message = parsed.success
    ? parsed.data.error.message
    : status >= 500
      ? ERROR_STRINGS.serviceUnavailableShort
      : ERROR_STRINGS.unexpectedResponse;

  if (status === 401 && isAuthenticatedRequest) {
    sessionStore.clear();
    window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
  }

  return new ApiError(message, status, code);
}

function toTransportError(error: unknown): ApiError {
  if (error instanceof DOMException && error.name === "TimeoutError") {
    return new ApiError(ERROR_STRINGS.timeoutShort, 0, API_ERROR_CODES.TIMEOUT);
  }

  if (error instanceof DOMException && error.name === "AbortError") {
    return new ApiError(ERROR_STRINGS.timeoutShort, 0, API_ERROR_CODES.TIMEOUT);
  }

  return new ApiError(ERROR_STRINGS.unreachable, 0, API_ERROR_CODES.NETWORK_ERROR);
}
