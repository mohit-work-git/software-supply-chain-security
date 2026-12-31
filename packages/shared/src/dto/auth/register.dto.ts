export type RegisterRequestDto = {
  name: string;
  email: string;
  password: string;
};

export type RegisterChallengeResponseDto = {
  requiresOtp: true;
  message: string;
};

export type RegisterOtpRequestDto = {
  email: string;
  otp: string;
};
