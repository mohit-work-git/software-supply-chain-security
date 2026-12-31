import { Navigate, Outlet, useLocation } from "react-router-dom";
import { APP_ROUTES } from "@/app/config/routes";
import { useSession } from "@/features/authentication/hooks/session-context";
import { SessionUnavailable } from "./session-unavailable";
import { SessionLoading } from "./session-loading";

export function RequireAuth() {
  const { status } = useSession();
  const location = useLocation();

  if (status === "loading") {
    return <SessionLoading />;
  }

  if (status === "unavailable") {
    return <SessionUnavailable />;
  }

  if (status !== "authenticated") {
    const next = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`${APP_ROUTES.login}?next=${next}`} replace />;
  }

  return <Outlet />;
}
