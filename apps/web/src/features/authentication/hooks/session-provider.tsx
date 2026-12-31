import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { SESSION_EXPIRED_EVENT } from "@/app/config/constants";
import { getCurrentUser } from "@/features/authentication/services/auth-api";
import { sessionStore } from "@/features/authentication/services/session-store";
import { isApiError } from "@/services/api/api-error";
import { SessionContext, type SessionStatus } from "./session-context";

const CURRENT_USER_QUERY_KEY = ["auth", "me"] as const;

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(() => sessionStore.getToken());

  const currentUserQuery = useQuery({
    queryKey: CURRENT_USER_QUERY_KEY,
    queryFn: getCurrentUser,
    enabled: Boolean(token),
    retry: false,
  });

  const clearSession = useCallback(() => {
    sessionStore.clear();
    setToken(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    const handleExpiredSession = () => {
      clearSession();
    };

    window.addEventListener(SESSION_EXPIRED_EVENT, handleExpiredSession);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpiredSession);
  }, [clearSession]);

  const establishSession = useCallback(
    async (nextToken: string) => {
      sessionStore.setToken(nextToken);
      setToken(nextToken);
      await queryClient.fetchQuery({
        queryKey: CURRENT_USER_QUERY_KEY,
        queryFn: getCurrentUser,
      });
    },
    [queryClient],
  );

  const refreshSession = useCallback(async () => {
    await currentUserQuery.refetch();
  }, [currentUserQuery]);

  const status = readSessionStatus({
    token,
    isLoading: currentUserQuery.isLoading,
    isError: currentUserQuery.isError,
    error: currentUserQuery.error,
    hasUser: Boolean(currentUserQuery.data),
  });

  const value = useMemo(
    () => ({
      status,
      user: currentUserQuery.data ?? null,
      establishSession,
      clearSession,
      refreshSession,
    }),
    [status, currentUserQuery.data, establishSession, clearSession, refreshSession],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

function readSessionStatus(input: {
  token: string | null;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  hasUser: boolean;
}): SessionStatus {
  if (!input.token) {
    return "anonymous";
  }

  if (input.isLoading) {
    return "loading";
  }

  if (input.hasUser) {
    return "authenticated";
  }

  if (input.isError && isApiError(input.error) && input.error.status === 401) {
    return "anonymous";
  }

  if (input.isError) {
    return "unavailable";
  }

  return "loading";
}
