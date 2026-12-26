import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { AUTHENTICATED_HOME } from "@/app/config/routes";
import { useSession } from "@/features/authentication/hooks/session-context";
import { useResendCooldown } from "@/features/authentication/hooks/use-resend-cooldown";
import {
  otpVerificationSchema,
  registerSchema,
  type OtpVerificationValues,
  type RegisterValues,
} from "@/features/authentication/schemas/auth-schemas";
import {
  registerAccount,
  resendRegisterOtp,
  verifyRegisterOtp,
} from "@/features/authentication/services/auth-api";
import { API_ERROR_CODES, isApiError } from "@/services/api/api-error";
import { readUserFacingError } from "@/services/api/user-facing-error";
import { REGISTER_STRINGS } from "./registerConstants.ts";

export function useRegister() {
  const navigate = useNavigate();
  const { establishSession } = useSession();
  const cooldown = useResendCooldown();
  const [pending, setPending] = useState<RegisterValues | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);
  const dismissToast = useCallback(() => setToastMessage(null), []);

  const registerForm = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "" },
    mode: "onTouched",
  });

  const otpForm = useForm<OtpVerificationValues>({
    resolver: zodResolver(otpVerificationSchema),
    defaultValues: { otp: "" },
    mode: "onTouched",
  });

  async function submitRegistration(values: RegisterValues) {
    setFormError(null);
    setToastMessage(null);
    try {
      const challenge = await registerAccount(values);
      setPending(values);
      setInfoMessage(challenge.message);
      cooldown.startCooldown();
    } catch (error) {
      if (isApiError(error) && error.code === API_ERROR_CODES.CONFLICT) {
        setToastMessage(REGISTER_STRINGS.alreadyRegistered);
        return;
      }

      setFormError(readUserFacingError(error));
    }
  }

  async function submitOtp(values: OtpVerificationValues) {
    if (!pending) {
      return;
    }

    setFormError(null);
    try {
      const result = await verifyRegisterOtp({ email: pending.email, otp: values.otp });
      await establishSession(result.token);
      navigate(AUTHENTICATED_HOME, { replace: true });
    } catch (error) {
      setFormError(readUserFacingError(error));
    }
  }

  async function resendCode() {
    if (!pending) {
      return;
    }

    setFormError(null);
    setIsResending(true);
    try {
      const challenge = await resendRegisterOtp({
        email: pending.email,
        password: pending.password,
      });
      setInfoMessage(challenge.message);
      cooldown.startCooldown();
    } catch (error) {
      setFormError(readUserFacingError(error));
    } finally {
      setIsResending(false);
    }
  }

  return {
    pending,
    formError,
    infoMessage,
    toastMessage,
    isResending,
    cooldown,
    registerForm,
    otpForm,
    dismissToast,
    submitRegistration,
    submitOtp,
    resendCode,
  };
}
