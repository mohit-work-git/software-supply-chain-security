import { useEffect, useLayoutEffect, useState } from "react";
import type { UserProfileDto } from "@sscs/shared";
import { getProfile, logout as logoutRequest } from "../api/auth-api";
import { clearStoredToken, readStoredToken, storeToken } from "./session";
import { setSessionExpiredListener } from "./session-expiry";

export const SESSION_EXPIRED_MESSAGE = "Your session expired. Sign in again.";

export function useSession() {
  const [token, setToken] = useState<string | null>(() => readStoredToken());
  const [profile, setProfile] = useState<UserProfileDto | null>(null);
  const [hasExpiredSession, setHasExpiredSession] = useState(false);

  useLayoutEffect(() => {
    setSessionExpiredListener(() => {
      clearStoredToken();
      setToken(null);
      setProfile(null);
      setHasExpiredSession(true);
    });

    return () => setSessionExpiredListener(null);
  }, []);

  useEffect(() => {
    if (!token) {
      return;
    }

    let cancelled = false;

    void getProfile(token)
      .then((user) => {
        if (!cancelled) {
          setProfile(user);
        }
      })
      .catch(() => {
        if (cancelled) {
          return;
        }
        clearStoredToken();
        setToken(null);
        setProfile(null);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  function authenticate(nextToken: string) {
    storeToken(nextToken);
    setToken(nextToken);
    setHasExpiredSession(false);
  }

  async function logout() {
    if (token) {
      await logoutRequest(token).catch(() => undefined);
    }
    clearSession();
  }

  function clearSession() {
    clearStoredToken();
    setToken(null);
    setProfile(null);
  }

  return {
    token,
    profile,
    hasExpiredSession,
    authenticate,
    logout,
    clearSession,
  };
}
