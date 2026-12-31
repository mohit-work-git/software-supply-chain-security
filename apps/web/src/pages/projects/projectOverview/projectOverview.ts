import { useQuery } from "@tanstack/react-query";
import { DEFAULT_PAGE } from "@/app/config/constants";
import { useProjectWorkspace } from "@/features/projects/hooks/use-project-workspace";
import { listScans } from "@/features/projects/services/project-api";
import { queryKeys } from "@/lib/query-keys";

export function useProjectOverview() {
  const workspace = useProjectWorkspace();
  const scansQuery = useQuery({
    queryKey: queryKeys.scans(workspace.projectId, DEFAULT_PAGE),
    queryFn: () => listScans(workspace.projectId, DEFAULT_PAGE),
    enabled: Boolean(workspace.projectId),
  });

  return { ...workspace, scansQuery, latestScan: scansQuery.data?.items[0] };
}
