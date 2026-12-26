export type LoginRequestDto = {
  email: string;
  password: string;
};

export type LoginChallengeResponseDto = {
  requiresOtp: true;
  message: string;
};

export type LoginOtpRequestDto = {
  email: string;
  otp: string;
};

export type LoginResponseDto = {
  token: string;
};
