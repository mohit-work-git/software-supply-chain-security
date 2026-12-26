import type { Request, Response } from "express";
import { readUserId } from "../../middleware/require-auth.js";
import type { AccountService } from "./account-service.js";
import type { LoginService } from "./login-service.js";
import type { PasswordResetService } from "./password-reset-service.js";
import type { RegistrationService } from "./registration-service.js";

export type AuthControllerDependencies = {
  registrationService: RegistrationService;
  loginService: LoginService;
  passwordResetService: PasswordResetService;
  accountService: AccountService;
};

export class AuthController {
  constructor(private readonly deps: AuthControllerDependencies) {}

  register = async (request: Request, response: Response): Promise<void> => {
    response.json(
      await this.deps.registrationService.register(
        request.body.name,
        request.body.email,
        request.body.password,
      ),
    );
  };

  verifyRegisterOtp = async (request: Request, response: Response): Promise<void> => {
    response.json(
      await this.deps.registrationService.verifyRegisterOtp(request.body.email, request.body.otp),
    );
  };

  resendRegisterOtp = async (request: Request, response: Response): Promise<void> => {
    response.json(
      await this.deps.registrationService.resendRegisterOtp(
        request.body.email,
        request.body.password,
      ),
    );
  };

  login = async (request: Request, response: Response): Promise<void> => {
    response.json(await this.deps.loginService.login(request.body.email, request.body.password));
  };

  resendLoginOtp = async (request: Request, response: Response): Promise<void> => {
    response.json(await this.deps.loginService.login(request.body.email, request.body.password));
  };

  verifyLoginOtp = async (request: Request, response: Response): Promise<void> => {
    response.json(
      await this.deps.loginService.verifyLoginOtp(request.body.email, request.body.otp),
    );
  };

  requestPasswordReset = async (request: Request, response: Response): Promise<void> => {
    response.json(await this.deps.passwordResetService.requestPasswordReset(request.body.email));
  };

  resetPassword = async (request: Request, response: Response): Promise<void> => {
    response.json(
      await this.deps.passwordResetService.resetPassword(
        request.body.email,
        request.body.otp,
        request.body.password,
      ),
    );
  };

  logout = async (request: Request, response: Response): Promise<void> => {
    await this.deps.loginService.logout(readUserId(request));
    response.status(204).send();
  };

  me = async (request: Request, response: Response): Promise<void> => {
    response.json(await this.deps.accountService.getProfile(readUserId(request)));
  };

  deleteAccount = async (request: Request, response: Response): Promise<void> => {
    await this.deps.accountService.deleteAccount(readUserId(request), request.body.password);
    response.status(204).send();
  };
}
