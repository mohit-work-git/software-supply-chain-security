import { ERROR_STRINGS } from "@/app/config/strings";
import { API_ERROR_CODES, isApiError } from "./api-error";

export function readUserFacingError(error: unknown): string {
  if (!isApiError(error)) {
    return ERROR_STRINGS.fallback;
  }

  if (error.code === API_ERROR_CODES.NETWORK_ERROR) {
    return ERROR_STRINGS.network;
  }

  if (error.code === API_ERROR_CODES.SERVICE_UNAVAILABLE || error.status >= 500) {
    return ERROR_STRINGS.serviceUnavailable;
  }

  if (error.code === API_ERROR_CODES.TIMEOUT) {
    return ERROR_STRINGS.timeout;
  }

  if (error.code === API_ERROR_CODES.UNEXPECTED_RESPONSE) {
    return ERROR_STRINGS.fallback;
  }

  if (error.code === API_ERROR_CODES.INTERNAL_ERROR) {
    return ERROR_STRINGS.fallback;
  }

  return error.message;
}
