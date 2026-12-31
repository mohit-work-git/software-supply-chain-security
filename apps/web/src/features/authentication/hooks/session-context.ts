import { createContext, useContext } from "react";
import type { UserProfileDto } from "@sscs/shared";
import { ERROR_STRINGS } from "@/app/config/strings";

export type SessionStatus = "loading" | "authenticated" | "anonymous" | "unavailable";

export type SessionContextValue = {
  status: SessionStatus;
  user: UserProfileDto | null;
  establishSession: (token: string) => Promise<void>;
  clearSession: () => void;
  refreshSession: () => Promise<void>;
};

export const SessionContext = createContext<SessionContextValue | null>(null);

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error(ERROR_STRINGS.sessionProviderMissing);
  }
  return context;
}
