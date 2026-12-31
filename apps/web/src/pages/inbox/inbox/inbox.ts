import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { DEFAULT_PAGE } from "@/app/config/constants";
import { useSession } from "@/features/authentication/hooks/session-context";
import {
  approvePackageChange,
  listNotifications,
  markAlertRead,
  rejectPackageChange,
} from "@/features/inbox/services/inbox-api";
import { queryKeys } from "@/lib/query-keys";
import { readUserFacingError } from "@/services/api/user-facing-error";

export function useInbox() {
  const queryClient = useQueryClient();
  const { user } = useSession();
  const [pages, setPages] = useState({
    alertsPage: DEFAULT_PAGE,
    approvalsPage: DEFAULT_PAGE,
  });
  const [actionError, setActionError] = useState<string | null>(null);
  const inboxQuery = useQuery({
    queryKey: [...queryKeys.notifications(pages.alertsPage), pages.approvalsPage],
    queryFn: () => listNotifications(pages),
  });

  async function refreshInbox() {
    await queryClient.invalidateQueries({ queryKey: ["notifications"] });
    await queryClient.invalidateQueries({ queryKey: ["projects"] });
  }

  const readMutation = useMutation({
    mutationFn: markAlertRead,
    onSuccess: refreshInbox,
  });
  const approveMutation = useMutation({
    mutationFn: approvePackageChange,
    onSuccess: refreshInbox,
  });
  const rejectMutation = useMutation({
    mutationFn: rejectPackageChange,
    onSuccess: refreshInbox,
  });

  async function runAction(action: () => Promise<unknown>) {
    setActionError(null);
    try {
      await action();
    } catch (error) {
      setActionError(readUserFacingError(error));
    }
  }

  return {
    setAlertsPage: (alertsPage: number) => setPages((current) => ({ ...current, alertsPage })),
    setApprovalsPage: (approvalsPage: number) =>
      setPages((current) => ({ ...current, approvalsPage })),
    currentUserId: user?.id ?? "",
    inboxQuery,
    actionError,
    isActing:
      readMutation.isPending || approveMutation.isPending || rejectMutation.isPending,
    markRead: (alertId: string) => runAction(() => readMutation.mutateAsync(alertId)),
    approve: (approvalId: string) =>
      runAction(() => approveMutation.mutateAsync(approvalId)),
    reject: (approvalId: string) =>
      runAction(() => rejectMutation.mutateAsync(approvalId)),
  };
}
