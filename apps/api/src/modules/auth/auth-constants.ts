export const AUTH_EMAIL = {
  REGISTER_TITLE: "Your registration code",
  LOGIN_TITLE: "Your login code",
  RESET_TITLE: "Your password reset code",
  ALREADY_REGISTERED_TITLE: "Account already registered",
  registerBody: (otp: string) => `Your registration code is ${otp}. It expires in 10 minutes.`,
  loginBody: (otp: string) => `Your login code is ${otp}. It expires in 10 minutes.`,
  resetBody: (otp: string) => `Your password reset code is ${otp}. It expires in 10 minutes.`,
  alreadyRegisteredBody:
    "An account already exists for this email. Sign in or reset your password.",
} as const;

export const AUTH_VALIDATION = {
  NAME_REQUIRED: "Name is required",
  EMAIL_INVALID: "Email is invalid",
  PASSWORD_REQUIRED: "Password is required",
  PASSWORD_TOO_SHORT: "Password must be at least 8 characters",
  OTP_FORMAT: "OTP must be a 6-digit code",
} as const;
