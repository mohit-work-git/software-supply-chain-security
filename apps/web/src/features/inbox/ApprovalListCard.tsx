import { ApprovalStatus, type PackageChangeApprovalDto } from "@sscs/shared";
import { approveChange, rejectChange } from "../../api/notification-api";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";
import { LoadingState } from "../../components/LoadingState";
import { StatusBanner } from "../../components/StatusBanner";
import { useStatus } from "../../hooks/use-status";
import { approvalStatusLabel, formatTimestamp } from "../../lib/labels";

type ApprovalListCardProps = {
  token: string;
  currentUserId: string;
  approvals: PackageChangeApprovalDto[];
  isLoading: boolean;
  onChanged: () => Promise<void>;
};

export function ApprovalListCard({
  token,
  currentUserId,
  approvals,
  isLoading,
  onChanged,
}: ApprovalListCardProps) {
  const { error, message, isBusy, setMessage, run } = useStatus();

  return (
    <Card title="Pending approvals">
      {isLoading ? <LoadingState message="Loading approvals…" /> : null}
      {!isLoading && approvals.length === 0 ? (
        <EmptyState message="No package changes waiting for your approval." />
      ) : null}
      {!isLoading && approvals.length > 0 ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Project</th>
                <th>Requested by</th>
                <th>Requested</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {approvals.map((approval) => {
                const canDecide =
                  approval.status === ApprovalStatus.PENDING &&
                  approval.requesterId !== currentUserId;

                return (
                  <tr key={approval.id}>
                    <td data-label="Project">
                      <strong>{approval.projectName}</strong>
                    </td>
                    <td data-label="Requested by">{approval.requesterEmail}</td>
                    <td data-label="Requested">{formatTimestamp(approval.createdAt)}</td>
                    <td className="cell-actions">
                      {canDecide ? (
                        <div className="button-row">
                          <Button
                            isBusy={isBusy}
                            onClick={() =>
                              void run(async () => {
                                await approveChange(token, approval.id);
                                setMessage("Approval accepted");
                                await onChanged();
                              })
                            }
                          >
                            Approve
                          </Button>
                          <Button
                            variant="danger"
                            isBusy={isBusy}
                            onClick={() =>
                              void run(async () => {
                                await rejectChange(token, approval.id);
                                setMessage("Approval rejected");
                                await onChanged();
                              })
                            }
                          >
                            Reject
                          </Button>
                        </div>
                      ) : (
                        <Badge>{approvalStatusLabel(approval.status)}</Badge>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}
      <StatusBanner message={error} tone="error" />
      <StatusBanner message={message} tone="success" />
    </Card>
  );
}
