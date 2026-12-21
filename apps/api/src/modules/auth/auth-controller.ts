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
    response.status(201).json(result);
  };

  login = async (request: Request, response: Response): Promise<void> => {
    const result = await this.authService.login(
      request.body.email,
      request.body.password,
    );
    response.json(result);
  };

  verifyLoginOtp = async (request: Request, response: Response): Promise<void> => {
    const result = await this.authService.verifyLoginOtp(
      request.body.email,
      request.body.otp,
    );
    response.json(result);
  };

  logout = async (request: Request, response: Response): Promise<void> => {
    await this.authService.logout(readUserId(request));
    response.status(204).send();
  };

  me = async (request: Request, response: Response): Promise<void> => {
    const profile = await this.authService.getProfile(readUserId(request));
    response.json(profile);
  };
}
