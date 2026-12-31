import type { UpdateFindingRequestDto } from "@sscs/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { DEFAULT_PAGE } from "@/app/config/constants";
import { useProjectWorkspace } from "@/features/projects/hooks/use-project-workspace";
import { listFindings, updateFinding } from "@/features/projects/services/project-api";
import { queryKeys } from "@/lib/query-keys";
import { readUserFacingError } from "@/services/api/user-facing-error";

export function useProjectFindings() {
  const queryClient = useQueryClient();
  const workspace = useProjectWorkspace();
  const [page, setPage] = useState(DEFAULT_PAGE);
  const [status, setStatus] = useState("");
  const [scope, setScope] = useState("");
  const [packageName, setPackageName] = useState("");
  const [applied, setApplied] = useState({ status: "", scope: "", packageName: "" });
  const [actionError, setActionError] = useState<string | null>(null);
  const queryKey = JSON.stringify({ page, ...applied });

  const findingsQuery = useQuery({
    queryKey: queryKeys.findings(workspace.projectId, queryKey),
    queryFn: () =>
      listFindings(workspace.projectId, {
        page,
        status: applied.status || undefined,
        scope: applied.scope || undefined,
        packageName: applied.packageName || undefined,
      }),
    enabled: Boolean(workspace.projectId),
  });

  const updateMutation = useMutation({
    mutationFn: ({
      findingId,
      nextStatus,
    }: {
      findingId: string;
      nextStatus: UpdateFindingRequestDto["status"];
    }) => updateFinding(findingId, nextStatus),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["project", workspace.projectId, "findings"],
      });
    },
  });

  function applyFilters() {
    setPage(DEFAULT_PAGE);
    setApplied({ status, scope, packageName });
  }

  function clearFilters() {
    setStatus("");
    setScope("");
    setPackageName("");
    setPage(DEFAULT_PAGE);
    setApplied({ status: "", scope: "", packageName: "" });
  }

  async function changeFindingStatus(
    findingId: string,
    nextStatus: UpdateFindingRequestDto["status"],
  ) {
    setActionError(null);
    try {
      await updateMutation.mutateAsync({ findingId, nextStatus });
    } catch (error) {
      setActionError(readUserFacingError(error));
    }
  }

  return {
    ...workspace,
    page,
    setPage,
    status,
    setStatus,
    scope,
    setScope,
    packageName,
    setPackageName,
    findingsQuery,
    actionError,
    isUpdating: updateMutation.isPending,
    applyFilters,
    clearFilters,
    changeFindingStatus,
  };
}
