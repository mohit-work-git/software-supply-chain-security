import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { DEFAULT_PAGE } from "@/app/config/constants";
import { useProjectWorkspace } from "@/features/projects/hooks/use-project-workspace";
import { listDependencies } from "@/features/projects/services/project-api";
import { queryKeys } from "@/lib/query-keys";

export function useProjectDependencies() {
  const { projectId } = useProjectWorkspace();
  const [page, setPage] = useState(DEFAULT_PAGE);
  const dependenciesQuery = useQuery({
    queryKey: queryKeys.dependencies(projectId, page),
    queryFn: () => listDependencies(projectId, page),
    enabled: Boolean(projectId),
  });

  return { page, setPage, dependenciesQuery };
}
