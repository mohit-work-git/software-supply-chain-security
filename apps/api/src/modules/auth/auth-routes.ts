import { Router } from "express";
import type { TokenService } from "../../crypto/token-service.js";
import { asyncHandler } from "../../http/async-handler.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { validateBody } from "../../middleware/validate.js";
import type { UserRepository } from "../../repositories/user-repository.js";
import type { AuthController } from "./auth-controller.js";
import {
  loginOtpSchema,
  loginSchema,
  passwordResetRequestSchema,
  passwordResetSchema,
  registerSchema,
} from "./auth-schemas.js";

export function createAuthRouter(
  controller: AuthController,
  tokenService: TokenService,
  users: UserRepository,
) {
  const router = Router();
  const auth = requireAuth(tokenService, users);

  router.post("/register", validateBody(registerSchema), asyncHandler(controller.register));
  router.post(
    "/register/otp",
    validateBody(loginOtpSchema),
    asyncHandler(controller.verifyRegisterOtp),
  );
  router.post(
    "/register/otp/resend",
    validateBody(loginSchema),
    asyncHandler(controller.resendRegisterOtp),
  );
  router.post("/login", validateBody(loginSchema), asyncHandler(controller.login));
  router.post(
    "/login/otp",
    validateBody(loginOtpSchema),
    asyncHandler(controller.verifyLoginOtp),
  );
  router.post(
    "/login/otp/resend",
    validateBody(loginSchema),
    asyncHandler(controller.resendLoginOtp),
  );
  router.post(
    "/password/forgot",
    validateBody(passwordResetRequestSchema),
    asyncHandler(controller.requestPasswordReset),
  );
  router.post(
    "/password/reset",
    validateBody(passwordResetSchema),
    asyncHandler(controller.resetPassword),
  );
  router.post("/logout", auth, asyncHandler(controller.logout));
  router.get("/me", auth, asyncHandler(controller.me));
  router.delete("/me", auth, asyncHandler(controller.deleteAccount));

  return router;
}
