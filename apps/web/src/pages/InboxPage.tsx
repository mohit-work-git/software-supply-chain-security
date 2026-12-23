import { MetricStrip } from "../components/MetricStrip";
import { PageHeader } from "../components/PageHeader";
import { StatusBanner } from "../components/StatusBanner";
import { AlertListCard } from "../features/inbox/AlertListCard";
import { ApprovalListCard } from "../features/inbox/ApprovalListCard";
import { useInbox } from "../features/inbox/use-inbox";

type InboxPageProps = {
  token: string;
  currentUserId: string;
};

export function InboxPage({ token, currentUserId }: InboxPageProps) {
  const { inbox, alerts, loadError, isLoading, reload } = useInbox(token);
  const unreadCount = alerts.filter((alert) => !alert.readAt).length;
  const approvalCount = inbox?.approvals.length ?? 0;

  return (
    <section className="stack">
      <PageHeader
        kicker="Needs attention"
        title="Inbox"
        description="Review pending package changes first, then vulnerability alerts."
      />
      <MetricStrip
        items={[
          { label: "Pending approvals", value: String(approvalCount), tone: "alerts" },
          { label: "Unread alerts", value: String(unreadCount), tone: "findings" },
          { label: "All alerts", value: String(alerts.length), tone: "members" },
        ]}
      />
      <ApprovalListCard
        token={token}
        currentUserId={currentUserId}
        approvals={inbox?.approvals ?? []}
        isLoading={isLoading}
        onChanged={reload}
      />
      <AlertListCard
        token={token}
        alerts={alerts}
        isLoading={isLoading}
        onChanged={reload}
      />
      <StatusBanner message={loadError} tone="error" />
    </section>
  );
}
