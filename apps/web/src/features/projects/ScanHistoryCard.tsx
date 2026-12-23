import type { ScanHistoryItem } from "../../api/types";
import { Badge } from "../../components/Badge";
import { Card } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";
import { formatTimestamp, scanStatusLabel } from "../../lib/labels";

type ScanHistoryCardProps = {
  scans: ScanHistoryItem[];
};

export function ScanHistoryCard({ scans }: ScanHistoryCardProps) {
  return (
    <Card title="Scan history">
      {scans.length === 0 ? (
        <EmptyState message="No scans yet." />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Status</th>
                <th>Started</th>
                <th>Queried</th>
                <th>New findings</th>
              </tr>
            </thead>
            <tbody>
              {scans.map((scan) => (
                <tr key={scan.id}>
                  <td data-label="Status">
                    <Badge tone={scan.status === "FAILED" ? "danger" : "success"}>
                      {scanStatusLabel(scan.status)}
                    </Badge>
                    {scan.error ? <p className="summary">{scan.error}</p> : null}
                  </td>
                  <td data-label="Started">{formatTimestamp(scan.startedAt)}</td>
                  <td data-label="Queried">{scan.queried}</td>
                  <td data-label="New findings">{scan.newFindings}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
