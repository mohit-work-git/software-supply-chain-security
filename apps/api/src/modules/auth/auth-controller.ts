import type { Request, Response } from "express";
import { readUserId } from "../../middleware/require-auth.js";
import type { AuthService } from "./auth-service.js";

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (request: Request, response: Response): Promise<void> => {
    const result = await this.authService.register(
      request.body.name,
      request.body.email,
      request.body.password,
    );
    response.json(result);
  };

  verifyRegisterOtp = async (request: Request, response: Response): Promise<void> => {
    const result = await this.authService.verifyRegisterOtp(
      request.body.email,
      request.body.otp,
    );
    response.json(result);
  };

  resendRegisterOtp = async (request: Request, response: Response): Promise<void> => {
    const result = await this.authService.resendRegisterOtp(
      request.body.email,
      request.body.password,
    );
    response.json(result);
  };

  login = async (request: Request, response: Response): Promise<void> => {
    const result = await this.authService.login(
      request.body.email,
      request.body.password,
    );
    response.json(result);
  };

  resendLoginOtp = async (request: Request, response: Response): Promise<void> => {
    const result = await this.authService.login(
      request.body.email,
      request.body.password,
    );
    response.json(result);
  };

  requestPasswordReset = async (request: Request, response: Response): Promise<void> => {
    const result = await this.authService.requestPasswordReset(request.body.email);
    response.json(result);
  };

  resetPassword = async (request: Request, response: Response): Promise<void> => {
    const result = await this.authService.resetPassword(
      request.body.email,
      request.body.otp,
      request.body.password,
    );
    response.json(result);
  };

  logout = async (request: Request, response: Response): Promise<void> => {
    await this.authService.logout(readUserId(request));
    response.status(204).send();
  };

  verifyLoginOtp = async (request: Request, response: Response): Promise<void> => {
    const result = await this.authService.verifyLoginOtp(
      request.body.email,
      request.body.otp,
    );
    response.json(result);
  };

  me = async (request: Request, response: Response): Promise<void> => {
    const profile = await this.authService.getProfile(readUserId(request));
    response.json(profile);
  };

  deleteAccount = async (request: Request, response: Response): Promise<void> => {
    await this.authService.deleteAccount(readUserId(request));
    response.status(204).send();
  };
}
