import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  forgotPasswordSchema,
  type ForgotPasswordValues,
} from "@/features/authentication/schemas/auth-schemas";
import { requestPasswordReset } from "@/features/authentication/services/auth-api";
import { readUserFacingError } from "@/services/api/user-facing-error";

export function useForgotPassword() {
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
    mode: "onTouched",
  });

  async function submit(values: ForgotPasswordValues) {
    setFormError(null);
    try {
      const result = await requestPasswordReset(values);
      setSuccessMessage(result.message);
    } catch (error) {
      setFormError(readUserFacingError(error));
    }
  }

  return {
    formError,
    successMessage,
    form,
    submit,
  };
}
