import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useSession } from "@/features/authentication/hooks/session-context";
import { useResendCooldown } from "@/features/authentication/hooks/use-resend-cooldown";
import {
  loginCredentialsSchema,
  otpVerificationSchema,
  type LoginCredentialsValues,
  type OtpVerificationValues,
} from "@/features/authentication/schemas/auth-schemas";
import {
  login,
  resendLoginOtp,
  verifyLoginOtp,
} from "@/features/authentication/services/auth-api";
import { readSafeReturnPath } from "@/lib/safe-return-path";
import { readUserFacingError } from "@/services/api/user-facing-error";

export function useLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const didResetPassword = Boolean(
    location.state &&
    typeof location.state === "object" &&
    "passwordReset" in location.state &&
    location.state.passwordReset,
  );
  const { establishSession } = useSession();
  const cooldown = useResendCooldown();
  const [credentials, setCredentials] = useState<LoginCredentialsValues | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);

  const credentialsForm = useForm<LoginCredentialsValues>({
    resolver: zodResolver(loginCredentialsSchema),
    defaultValues: { email: "", password: "" },
    mode: "onTouched",
  });

  const otpForm = useForm<OtpVerificationValues>({
    resolver: zodResolver(otpVerificationSchema),
    defaultValues: { otp: "" },
    mode: "onTouched",
  });

  async function submitCredentials(values: LoginCredentialsValues) {
    setFormError(null);
    try {
      const challenge = await login(values);
      setCredentials(values);
      setInfoMessage(challenge.message);
      cooldown.startCooldown();
    } catch (error) {
      setFormError(readUserFacingError(error));
    }
  }

  async function submitOtp(values: OtpVerificationValues) {
    if (!credentials) {
      return;
    }

    setFormError(null);
    try {
      const result = await verifyLoginOtp({ email: credentials.email, otp: values.otp });
      await establishSession(result.token);
      navigate(readSafeReturnPath(searchParams.get("next")), { replace: true });
    } catch (error) {
      setFormError(readUserFacingError(error));
    }
  }

  async function resendCode() {
    if (!credentials) {
      return;
    }

    setFormError(null);
    setIsResending(true);
    try {
      const challenge = await resendLoginOtp(credentials);
      setInfoMessage(challenge.message);
      cooldown.startCooldown();
    } catch (error) {
      setFormError(readUserFacingError(error));
    } finally {
      setIsResending(false);
    }
  }

  function useDifferentAccount() {
    setCredentials(null);
    setInfoMessage(null);
    otpForm.reset();
  }

  return {
    didResetPassword,
    credentials,
    formError,
    infoMessage,
    isResending,
    cooldown,
    credentialsForm,
    otpForm,
    submitCredentials,
    submitOtp,
    resendCode,
    useDifferentAccount,
  };
}
