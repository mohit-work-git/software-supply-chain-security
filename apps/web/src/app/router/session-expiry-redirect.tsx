import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { SESSION_EXPIRED_EVENT } from "@/app/config/constants";
import { APP_ROUTES } from "@/app/config/routes";

export function SessionExpiryRedirect() {
  const navigate = useNavigate();

  useEffect(() => {
    const handleExpiredSession = () => {
      navigate(APP_ROUTES.sessionExpired, { replace: true });
    };

    window.addEventListener(SESSION_EXPIRED_EVENT, handleExpiredSession);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpiredSession);
  }, [navigate]);

  return null;
}
