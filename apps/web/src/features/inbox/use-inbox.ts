import { useEffect, useState } from "react";
import type { AlertDto, NotificationInboxDto } from "@sscs/shared";
import { readErrorMessage } from "../../api/client";
import { listAlerts, listNotifications } from "../../api/notification-api";

export function useInbox(token: string) {
  const [inbox, setInbox] = useState<NotificationInboxDto | null>(null);
  const [alerts, setAlerts] = useState<AlertDto[]>([]);
  const [loadError, setLoadError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  async function reload() {
    const [notifications, alertList] = await Promise.all([
      listNotifications(token),
      listAlerts(token),
    ]);
    setInbox(notifications);
    setAlerts(alertList);
  }

  useEffect(() => {
    let cancelled = false;

    void Promise.all([listNotifications(token), listAlerts(token)])
      .then(([notifications, alertList]) => {
        if (cancelled) {
          return;
        }
        setInbox(notifications);
        setAlerts(alertList);
        setLoadError("");
        setIsLoading(false);
      })
      .catch((caught) => {
        if (!cancelled) {
          setLoadError(readErrorMessage(caught));
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  return { inbox, alerts, loadError, isLoading, reload };
}
