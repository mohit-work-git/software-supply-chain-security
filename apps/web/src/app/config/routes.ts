export const APP_ROUTES = {
  home: "/",
  login: "/login",
  register: "/register",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  account: "/account",
  sessionExpired: "/session-expired",
} as const;

export const AUTHENTICATED_HOME = APP_ROUTES.account;
