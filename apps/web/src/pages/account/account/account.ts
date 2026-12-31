import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { APP_ROUTES } from "@/app/config/routes";
import { useSession } from "@/features/authentication/hooks/session-context";
import {
  deleteAccountSchema,
  type DeleteAccountValues,
} from "@/features/authentication/schemas/auth-schemas";
import { deleteAccount, logout } from "@/features/authentication/services/auth-api";
import { readUserFacingError } from "@/services/api/user-facing-error";

export function useAccount() {
  const navigate = useNavigate();
  const { user, clearSession } = useSession();
  const [formError, setFormError] = useState<string | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const deleteForm = useForm<DeleteAccountValues>({
    resolver: zodResolver(deleteAccountSchema),
    defaultValues: { password: "" },
    mode: "onTouched",
  });

  async function signOut() {
    setIsSigningOut(true);
    setFormError(null);
    try {
      await logout();
    } catch {
      // Local session still needs to end if the token is already invalid.
    } finally {
      clearSession();
      navigate(APP_ROUTES.login, { replace: true });
    }
  }

  async function confirmDelete(values: DeleteAccountValues) {
    setFormError(null);
    try {
      await deleteAccount(values);
      clearSession();
      navigate(APP_ROUTES.login, { replace: true });
    } catch (error) {
      setFormError(readUserFacingError(error));
    }
  }

  return {
    user,
    formError,
    isDeleteOpen,
    isSigningOut,
    deleteForm,
    setIsDeleteOpen,
    signOut,
    confirmDelete,
  };
}
