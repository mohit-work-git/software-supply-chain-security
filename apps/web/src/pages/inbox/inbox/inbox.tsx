import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageLoading } from "@/components/shared/page-loading";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { QueryError } from "@/components/shared/query-error";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format-date-time";
import { useInbox } from "./inbox.ts";
import { INBOX_STRINGS } from "./inboxConstants.ts";
import { inboxStyles } from "./inboxStyles.ts";

export function Inbox() {
  const inbox = useInbox();

  if (inbox.inboxQuery.isLoading) {
    return <PageLoading />;
  }

  if (inbox.inboxQuery.isError) {
    return (
      <QueryError
        error={inbox.inboxQuery.error}
        onRetry={() => void inbox.inboxQuery.refetch()}
      />
    );
  }

  const data = inbox.inboxQuery.data;
  if (!data) {
    return <PageLoading />;
  }

  return (
    <div className={inboxStyles.page}>
      <PageHeader title={INBOX_STRINGS.title} description={INBOX_STRINGS.description} />
      {inbox.actionError ? <Alert tone="danger">{inbox.actionError}</Alert> : null}
      <section className={inboxStyles.section}>
        <h2 className="text-lg font-semibold">{INBOX_STRINGS.alerts}</h2>
        {data.alerts.items.length === 0 ? (
          <EmptyState
            title={INBOX_STRINGS.emptyAlerts}
            description={INBOX_STRINGS.emptyAlertsDescription}
          />
        ) : (
          data.alerts.items.map((alert) => (
            <article key={alert.id} className={inboxStyles.item}>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">{alert.title}</p>
                <Badge tone={alert.readAt ? "muted" : "info"}>
                  {alert.readAt ? INBOX_STRINGS.read : INBOX_STRINGS.unread}
                </Badge>
              </div>
              <p className={inboxStyles.meta}>{formatDateTime(alert.createdAt)}</p>
              {!alert.readAt ? (
                <div className={inboxStyles.actions}>
                  <Button
                    variant="outline"
                    disabled={inbox.isActing}
                    onClick={() => void inbox.markRead(alert.id)}
                  >
                    {INBOX_STRINGS.markRead}
                  </Button>
                </div>
              ) : null}
            </article>
          ))
        )}
        <PaginationBar
          page={data.alerts.page}
          limit={data.alerts.limit}
          total={data.alerts.total}
          onPageChange={inbox.setAlertsPage}
        />
      </section>
      <section className={inboxStyles.section}>
        <h2 className="text-lg font-semibold">{INBOX_STRINGS.approvals}</h2>
        {data.approvals.items.length === 0 ? (
          <EmptyState
            title={INBOX_STRINGS.emptyApprovals}
            description={INBOX_STRINGS.emptyApprovalsDescription}
          />
        ) : (
          data.approvals.items.map((approval) => (
            <article key={approval.id} className={inboxStyles.item}>
              <p className="font-medium">{approval.projectName}</p>
              <p className={inboxStyles.meta}>
                {INBOX_STRINGS.requestedBy} {approval.requesterEmail} ·{" "}
                {formatDateTime(approval.createdAt)}
              </p>
              {approval.requesterId === inbox.currentUserId ? null : (
                <div className={inboxStyles.actions}>
                  <Button
                    disabled={inbox.isActing}
                    onClick={() => void inbox.approve(approval.id)}
                  >
                    {INBOX_STRINGS.approve}
                  </Button>
                  <Button
                    variant="outline"
                    disabled={inbox.isActing}
                    onClick={() => void inbox.reject(approval.id)}
                  >
                    {INBOX_STRINGS.reject}
                  </Button>
                </div>
              )}
            </article>
          ))
        )}
        <PaginationBar
          page={data.approvals.page}
          limit={data.approvals.limit}
          total={data.approvals.total}
          onPageChange={inbox.setApprovalsPage}
        />
      </section>
    </div>
  );
}
