import { useEffect, useState } from "react";
import type { ProjectDto } from "@sscs/shared";
import { listProjects } from "../../api/project-api";
import { readErrorMessage } from "../../api/client";

export function useProjects(token: string) {
  const [projects, setProjects] = useState<ProjectDto[]>([]);
  const [loadError, setLoadError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  async function reload() {
    setProjects(await listProjects(token));
  }

  useEffect(() => {
    let cancelled = false;

    void listProjects(token)
      .then((result) => {
        if (!cancelled) {
          setProjects(result);
          setLoadError("");
          setIsLoading(false);
        }
      })
      .catch((caught) => {
        if (!cancelled) {
          setLoadError(readErrorMessage(caught));
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  return { projects, loadError, isLoading, reload };
}
