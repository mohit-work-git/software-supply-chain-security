import { useState } from "react";
import { ACTION_STRINGS, SESSION_STRINGS } from "@/app/config/strings";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useSession } from "@/features/authentication/hooks/session-context";

export function SessionUnavailable() {
  const { refreshSession, clearSession } = useSession();
  const [isRetrying, setIsRetrying] = useState(false);

  async function retrySession() {
    setIsRetrying(true);
    try {
      await refreshSession();
    } finally {
      setIsRetrying(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md rounded-lg border border-border bg-surface p-6 shadow-card ring-1 ring-primary/10">
        <h1 className="text-lg font-semibold">{SESSION_STRINGS.unavailableTitle}</h1>
        <p className="mt-2 text-sm text-muted">
          {SESSION_STRINGS.unavailableDescription}
        </p>
        <div className="mt-5 flex gap-3">
          <Button disabled={isRetrying} onClick={() => void retrySession()}>
            {isRetrying ? (
              <>
                <Spinner label={SESSION_STRINGS.retryingSession} />
                {SESSION_STRINGS.retrying}
              </>
            ) : (
              ACTION_STRINGS.retry
            )}
          </Button>
          <Button variant="outline" disabled={isRetrying} onClick={clearSession}>
            {SESSION_STRINGS.signInAgain}
          </Button>
        </div>
      </div>
    </div>
  );
}
