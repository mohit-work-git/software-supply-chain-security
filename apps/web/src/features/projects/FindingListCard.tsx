import { useState } from "react";
import { FindingStatus, type FindingDto } from "@sscs/shared";
import { explainFinding, updateFinding } from "../../api/finding-api";
import type { FindingExplanation } from "../../api/types";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";
import { StatusBanner } from "../../components/StatusBanner";
import { useStatus } from "../../hooks/use-status";
import { findingStatusLabel, scopeLabel, severityTone } from "../../lib/labels";

type FindingListCardProps = {
  token: string;
  findings: FindingDto[];
  canManageProject: boolean;
  onChanged: () => Promise<void>;
  title?: string;
};

export function FindingListCard({
  token,
  findings,
  canManageProject,
  onChanged,
  title = "Findings",
}: FindingListCardProps) {
  const [explanation, setExplanation] = useState<FindingExplanation | null>(null);
  const { error, message, isBusy, setMessage, run } = useStatus();

  return (
    <Card title={title}>
      {findings.length === 0 ? (
        <EmptyState message="No findings in this view. Scan the project after dependencies are uploaded." />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Finding</th>
                <th>Severity</th>
                <th>Package</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {findings.map((finding) => (
                <tr key={finding.id}>
                  <td data-label="Finding">
                    <strong>{finding.packageName}</strong>
                    <p className="summary">
                      {finding.osvId}
                      {finding.summary ? ` · ${finding.summary}` : ""}
                    </p>
                  </td>
                  <td data-label="Severity">
                    {finding.severity ? (
                      <Badge tone={severityTone(finding.severity)}>{finding.severity}</Badge>
                    ) : (
                      <Badge>Unknown</Badge>
                    )}
                  </td>
                  <td data-label="Package">
                    {scopeLabel(finding.scope)} · {finding.installedVersion}
                  </td>
                  <td data-label="Status">
                    <Badge tone={finding.status === FindingStatus.OPEN ? "danger" : "neutral"}>
                      {findingStatusLabel(finding.status)}
                    </Badge>
                  </td>
                  <td className="cell-actions">
                    <div className="button-row">
                      {canManageProject && finding.status === FindingStatus.OPEN ? (
                        <>
                          <Button
                            variant="secondary"
                            isBusy={isBusy}
                            onClick={() =>
                              void run(async () => {
                                await updateFinding(token, finding.id, "IGNORED");
                                setMessage("Finding ignored");
                                await onChanged();
                              })
                            }
                          >
                            Ignore
                          </Button>
                          <Button
                            variant="secondary"
                            isBusy={isBusy}
                            onClick={() =>
                              void run(async () => {
                                await updateFinding(token, finding.id, "FIXED");
                                setMessage("Finding marked fixed");
                                await onChanged();
                              })
                            }
                          >
                            Mark fixed
                          </Button>
                        </>
                      ) : null}
                      <Button
                        isBusy={isBusy}
                        onClick={() =>
                          void run(async () => {
                            setExplanation(await explainFinding(token, finding.id));
                          })
                        }
                      >
                        Explain
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {explanation ? (
        <p className="answer">
          {explanation.explanation}
          {explanation.fixNote ? ` ${explanation.fixNote}` : ""}
        </p>
      ) : null}
      <StatusBanner message={error} tone="error" />
      <StatusBanner message={message} tone="success" />
    </Card>
  );
}
