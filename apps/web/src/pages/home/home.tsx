import { Navigate } from "react-router-dom";
import { APP_ROUTES, AUTHENTICATED_HOME } from "@/app/config/routes";
import { SessionLoading } from "@/features/authentication/components/session-loading";
import { SessionUnavailable } from "@/features/authentication/components/session-unavailable";
import { useHome } from "./home.ts";

export function Home() {
  const { status } = useHome();

  if (status === "loading") {
    return <SessionLoading />;
  }

  if (status === "unavailable") {
    return <SessionUnavailable />;
  }

  if (status === "authenticated") {
    return <Navigate to={AUTHENTICATED_HOME} replace />;
  }

  return <Navigate to={APP_ROUTES.login} replace />;
}
