import type { AlertDto } from "@sscs/shared";
import { markAlertRead } from "../../api/notification-api";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";
import { LoadingState } from "../../components/LoadingState";
import { StatusBanner } from "../../components/StatusBanner";
import { useStatus } from "../../hooks/use-status";
import { formatTimestamp } from "../../lib/labels";

type AlertListCardProps = {
  token: string;
  alerts: AlertDto[];
  isLoading: boolean;
  onChanged: () => Promise<void>;
};

export function AlertListCard({
  token,
  alerts,
  isLoading,
  onChanged,
}: AlertListCardProps) {
  const { error, message, isBusy, setMessage, run } = useStatus();

  return (
    <Card title="Alerts">
      {isLoading ? <LoadingState message="Loading alerts…" /> : null}
      {!isLoading && alerts.length === 0 ? (
        <EmptyState message="No alerts yet. New findings will show up here." />
      ) : null}
      {!isLoading && alerts.length > 0 ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Alert</th>
                <th>Status</th>
                <th>Received</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {alerts.map((alert) => (
                <tr key={alert.id} className={alert.readAt ? undefined : "row-unread"}>
                  <td data-label="Alert">
                    <strong>{alert.title}</strong>
                  </td>
                  <td data-label="Status">
                    <Badge tone={alert.readAt ? "neutral" : "warning"}>
                      {alert.readAt ? "Read" : "Unread"}
                    </Badge>
                  </td>
                  <td data-label="Received">{formatTimestamp(alert.createdAt)}</td>
                  <td className="cell-actions">
                    {alert.readAt ? null : (
                      <Button
                        variant="secondary"
                        isBusy={isBusy}
                        onClick={() =>
                          void run(async () => {
                            await markAlertRead(token, alert.id);
                            setMessage("Alert marked read");
                            await onChanged();
                          })
                        }
                      >
                        Mark read
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <StatusBanner message={error} tone="error" />
      <StatusBanner message={message} tone="success" />
    </Card>
  );
}
