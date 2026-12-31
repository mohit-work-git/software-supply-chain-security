import { OTP_TTL_MS } from "../../constants/index.js";

const MILLISECONDS_PER_MINUTE = 60 * 1000;
const OTP_EXPIRY_MINUTES = OTP_TTL_MS / MILLISECONDS_PER_MINUTE;

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function otpText(heading: string, otp: string): string {
  return [
    "Supply Chain Security",
    "",
    heading,
    "",
    `Your one-time code: ${otp}`,
    "",
    `This code expires in ${OTP_EXPIRY_MINUTES} minutes.`,
    "If you did not request this, you can ignore this email.",
  ].join("\n");
}

function emailHtml(heading: string, bodyHtml: string): string {
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#eef4f4;font-family:Segoe UI,Arial,sans-serif;color:#12202b;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #cfdcda;border-radius:12px;">
      <tr>
        <td style="padding:20px 24px;background:#0f6e6b;color:#f4fbfb;border-radius:12px 12px 0 0;font-size:16px;font-weight:600;">
          Supply Chain Security
        </td>
      </tr>
      <tr>
        <td style="padding:24px;">
          <p style="margin:0 0 12px;font-size:18px;font-weight:600;">${escapeHtml(heading)}</p>
          ${bodyHtml}
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function otpHtml(heading: string, otp: string): string {
  const safeOtp = escapeHtml(otp);

  return emailHtml(
    heading,
    `<p style="margin:0 0 20px;font-size:14px;line-height:1.5;color:#5b6b78;">
            Use this one-time code to continue. It expires in ${OTP_EXPIRY_MINUTES} minutes.
          </p>
          <p style="margin:0 0 20px;padding:16px;background:#e7f0ef;border-radius:8px;text-align:center;font-size:28px;letter-spacing:0.28em;font-weight:700;color:#0f6e6b;">
            ${safeOtp}
          </p>
          <p style="margin:0;font-size:13px;line-height:1.5;color:#5b6b78;">
            If you did not request this email, you can ignore it. Do not share this code with anyone.
          </p>`,
  );
}

export const AUTH_EMAIL = {
  REGISTER_TITLE: "Your registration code",
  LOGIN_TITLE: "Your login code",
  RESET_TITLE: "Your password reset code",
  registerBody: (otp: string) => otpText("Confirm your new account", otp),
  loginBody: (otp: string) => otpText("Confirm your sign-in", otp),
  resetBody: (otp: string) => otpText("Reset your password", otp),
  registerHtml: (otp: string) => otpHtml("Confirm your new account", otp),
  loginHtml: (otp: string) => otpHtml("Confirm your sign-in", otp),
  resetHtml: (otp: string) => otpHtml("Reset your password", otp),
} as const;

export const AUTH_VALIDATION = {
  NAME_REQUIRED: "Name is required",
  EMAIL_INVALID: "Email is invalid",
  PASSWORD_REQUIRED: "Password is required",
  PASSWORD_TOO_SHORT: "Password must be at least 8 characters",
  OTP_FORMAT: "OTP must be a 6-digit code",
} as const;
