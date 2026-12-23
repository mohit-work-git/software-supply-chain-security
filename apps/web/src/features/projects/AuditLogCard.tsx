import type { AuditLogItem } from "../../api/types";
import { Card } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";
import { auditActionLabel, formatTimestamp } from "../../lib/labels";

type AuditLogCardProps = {
  auditLogs: AuditLogItem[];
};

export function AuditLogCard({ auditLogs }: AuditLogCardProps) {
  return (
    <Card title="Audit log">
      {auditLogs.length === 0 ? (
        <EmptyState message="No audit events yet." />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Event</th>
                <th>When</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td data-label="Event">
                    <strong>{auditActionLabel(log.action)}</strong>
                  </td>
                  <td data-label="When">{formatTimestamp(log.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
