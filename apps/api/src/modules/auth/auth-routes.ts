import { Router } from "express";
import { AUTH_ROUTES } from "../../constants/index.js";
import type { TokenService } from "../../crypto/token-service.js";
import { asyncHandler } from "../../http/async-handler.js";
import { createRateLimiter } from "../../middleware/rate-limit.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { validateBody } from "../../middleware/validate.js";
import type { UserRepository } from "../../repositories/user-repository.js";
import type { AuthController } from "./auth-controller.js";
import {
  deleteAccountSchema,
  loginOtpSchema,
  loginSchema,
  passwordResetRequestSchema,
  passwordResetSchema,
  registerSchema,
} from "./auth-schemas.js";

export type AuthRouteDependencies = {
  controller: AuthController;
  tokenService: TokenService;
  users: UserRepository;
};

export function createAuthRouter(deps: AuthRouteDependencies) {
  const router = Router();
  const auth = requireAuth(deps.tokenService, deps.users);
  const limit = createRateLimiter();
  const controller = deps.controller;

  router.post(AUTH_ROUTES.REGISTER, limit, validateBody(registerSchema), asyncHandler(controller.register));
  router.post(AUTH_ROUTES.REGISTER_OTP, limit, validateBody(loginOtpSchema), asyncHandler(controller.verifyRegisterOtp));
  router.post(AUTH_ROUTES.REGISTER_OTP_RESEND, limit, validateBody(loginSchema), asyncHandler(controller.resendRegisterOtp));
  router.post(AUTH_ROUTES.LOGIN, limit, validateBody(loginSchema), asyncHandler(controller.login));
  router.post(AUTH_ROUTES.LOGIN_OTP, limit, validateBody(loginOtpSchema), asyncHandler(controller.verifyLoginOtp));
  router.post(AUTH_ROUTES.LOGIN_OTP_RESEND, limit, validateBody(loginSchema), asyncHandler(controller.resendLoginOtp));
  router.post(AUTH_ROUTES.PASSWORD_FORGOT, limit, validateBody(passwordResetRequestSchema), asyncHandler(controller.requestPasswordReset));
  router.post(AUTH_ROUTES.PASSWORD_RESET, limit, validateBody(passwordResetSchema), asyncHandler(controller.resetPassword));
  router.post(AUTH_ROUTES.LOGOUT, auth, asyncHandler(controller.logout));
  router.get(AUTH_ROUTES.ME, auth, asyncHandler(controller.me));
  router.delete(
    AUTH_ROUTES.ME,
    auth,
    validateBody(deleteAccountSchema),
    asyncHandler(controller.deleteAccount),
  );

  return router;
}
