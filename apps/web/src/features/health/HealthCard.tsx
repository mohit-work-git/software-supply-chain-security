import { useEffect, useState } from "react";
import type { HealthResponseDto } from "@sscs/shared";
import { readErrorMessage } from "../../api/client";
import { getHealth } from "../../api/health-api";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { LoadingState } from "../../components/LoadingState";
import { StatusBanner } from "../../components/StatusBanner";

export function HealthCard() {
  const [health, setHealth] = useState<HealthResponseDto | null>(null);
  const [error, setError] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;

    void getHealth()
      .then((result) => {
        if (!cancelled) {
          setHealth(result);
          setError("");
        }
      })
      .catch((caught) => {
        if (!cancelled) {
          setError(readErrorMessage(caught));
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  function handleRefresh() {
    setIsBusy(true);
    void getHealth()
      .then((result) => {
        setHealth(result);
        setError("");
      })
      .catch((caught) => {
        setError(readErrorMessage(caught));
      })
      .finally(() => {
        setIsBusy(false);
      });
  }

  return (
    <Card title="API status">
      {health ? (
        <p>
          <Badge tone={health.status === "ok" ? "success" : "warning"}>
            {health.status === "ok" ? "Healthy" : health.status}
          </Badge>{" "}
          {health.service}
        </p>
      ) : (
        <LoadingState message="Checking API status…" />
      )}
      <Button variant="secondary" isBusy={isBusy} onClick={handleRefresh}>
        Refresh
      </Button>
      <StatusBanner message={error} tone="error" />
    </Card>
  );
}
