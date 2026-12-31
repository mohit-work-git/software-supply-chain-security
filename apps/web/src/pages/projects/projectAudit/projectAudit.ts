import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { DEFAULT_PAGE } from "@/app/config/constants";
import { useProjectWorkspace } from "@/features/projects/hooks/use-project-workspace";
import { listAuditLogs } from "@/features/projects/services/project-api";
import { queryKeys } from "@/lib/query-keys";

export function useProjectAudit() {
  const workspace = useProjectWorkspace();
  const [page, setPage] = useState(DEFAULT_PAGE);
  const auditQuery = useQuery({
    queryKey: queryKeys.auditLogs(workspace.projectId, page),
    queryFn: () => listAuditLogs(workspace.projectId, page),
    enabled: Boolean(workspace.projectId),
  });

  return { ...workspace, page, setPage, auditQuery };
}
