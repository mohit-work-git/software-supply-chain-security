import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { DEFAULT_PAGE } from "@/app/config/constants";
import { useProjectWorkspace } from "@/features/projects/hooks/use-project-workspace";
import { listScans, startScan } from "@/features/projects/services/project-api";
import { queryKeys } from "@/lib/query-keys";
import { readUserFacingError } from "@/services/api/user-facing-error";

export function useProjectScans() {
  const queryClient = useQueryClient();
  const workspace = useProjectWorkspace();
  const [page, setPage] = useState(DEFAULT_PAGE);
  const [actionError, setActionError] = useState<string | null>(null);
  const scansQuery = useQuery({
    queryKey: queryKeys.scans(workspace.projectId, page),
    queryFn: () => listScans(workspace.projectId, page),
    enabled: Boolean(workspace.projectId),
  });

  const scanMutation = useMutation({
    mutationFn: () => startScan(workspace.projectId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["project", workspace.projectId],
      });
    },
  });

  async function runScan() {
    setActionError(null);
    try {
      await scanMutation.mutateAsync();
    } catch (error) {
      setActionError(readUserFacingError(error));
    }
  }

  return {
    ...workspace,
    page,
    setPage,
    scansQuery,
    actionError,
    isScanning: scanMutation.isPending,
    runScan,
  };
}
