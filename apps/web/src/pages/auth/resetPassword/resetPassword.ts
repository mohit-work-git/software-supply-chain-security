import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { APP_ROUTES } from "@/app/config/routes";
import {
  resetPasswordSchema,
  type ResetPasswordValues,
} from "@/features/authentication/schemas/auth-schemas";
import { resetPassword } from "@/features/authentication/services/auth-api";
import { readUserFacingError } from "@/services/api/user-facing-error";

export function useResetPassword() {
  const navigate = useNavigate();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { email: "", otp: "", password: "", confirmPassword: "" },
    mode: "onTouched",
  });

  async function submit(values: ResetPasswordValues) {
    setFormError(null);
    try {
      await resetPassword({
        email: values.email,
        otp: values.otp,
        password: values.password,
      });
      navigate(APP_ROUTES.login, { replace: true, state: { passwordReset: true } });
    } catch (error) {
      setFormError(readUserFacingError(error));
    }
  }

  return {
    formError,
    form,
    submit,
  };
}
