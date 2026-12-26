import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { DEFAULT_PAGE } from "@/app/config/constants";
import { listProjects } from "@/features/projects/services/project-api";
import { queryKeys } from "@/lib/query-keys";

export function useProjectList() {
  const [page, setPage] = useState(DEFAULT_PAGE);
  const projectsQuery = useQuery({
    queryKey: queryKeys.projects(page),
    queryFn: () => listProjects(page),
  });

  return { page, setPage, projectsQuery };
}
