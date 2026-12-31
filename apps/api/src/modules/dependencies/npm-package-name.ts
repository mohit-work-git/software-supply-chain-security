import { ERROR_MESSAGES, MAX_NPM_PACKAGE_NAME_LENGTH } from "../../constants/index.js";
import { ValidationError } from "../../errors/app-error.js";

const NULL_BYTE = "\u0000";
const NPM_PACKAGE_NAME_PATTERN =
  /^(?:@[A-Za-z0-9~][A-Za-z0-9._~-]*\/)?[A-Za-z0-9~][A-Za-z0-9._~-]*$/;

export function isValidNpmPackageName(packageName: string): boolean {
  return (
    packageName.length > 0 &&
    packageName.length <= MAX_NPM_PACKAGE_NAME_LENGTH &&
    !packageName.includes(NULL_BYTE) &&
    !packageName.includes("..") &&
    NPM_PACKAGE_NAME_PATTERN.test(packageName)
  );
}

export function assertValidPackageName(packageName: string): void {
  if (packageName.trim() === "") {
    throw new ValidationError(ERROR_MESSAGES.EMPTY_PACKAGE_NAME);
  }
  if (!isValidNpmPackageName(packageName)) {
    throw new ValidationError(`${ERROR_MESSAGES.INVALID_PACKAGE_NAME}: ${packageName}`);
  }
}
