import { Navigate, Outlet, useSearchParams } from "react-router-dom";
import { useSession } from "@/features/authentication/hooks/session-context";
import { readSafeReturnPath } from "@/lib/safe-return-path";
import { SessionLoading } from "./session-loading";
import { SessionUnavailable } from "./session-unavailable";

export function RedirectIfAuthenticated() {
  const { status } = useSession();
  const [searchParams] = useSearchParams();

  if (status === "loading") {
    return <SessionLoading />;
  }

  if (status === "unavailable") {
    return <SessionUnavailable />;
  }

  if (status === "authenticated") {
    return <Navigate to={readSafeReturnPath(searchParams.get("next"))} replace />;
  }

  return <Outlet />;
}
