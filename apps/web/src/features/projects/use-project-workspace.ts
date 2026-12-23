import { useEffect, useState } from "react";
import type {
  DependencyDto,
  FindingDto,
  ProjectDto,
  ProjectMemberDto,
} from "@sscs/shared";
import { readErrorMessage } from "../../api/client";
import {
  getProject,
  listAuditLogs,
  listContributors,
  listDependencies,
  listFindings,
  listScans,
} from "../../api/project-api";
import type { AuditLogItem, ScanHistoryItem } from "../../api/types";

type ProjectWorkspace = {
  project: ProjectDto | null;
  dependencies: DependencyDto[];
  findings: FindingDto[];
  scans: ScanHistoryItem[];
  members: ProjectMemberDto[];
  auditLogs: AuditLogItem[];
  loadError: string;
};

export function useProjectWorkspace(token: string, projectId: string) {
  const [workspace, setWorkspace] = useState<ProjectWorkspace>(emptyWorkspace);
  const [isLoading, setIsLoading] = useState(true);

  async function reload() {
    setWorkspace(await loadProjectWorkspace(token, projectId));
  }

  useEffect(() => {
    let cancelled = false;

    void loadProjectWorkspace(token, projectId)
      .then((result) => {
        if (!cancelled) {
          setWorkspace(result);
          setIsLoading(false);
        }
      })
      .catch((caught) => {
        if (!cancelled) {
          setWorkspace({
            ...emptyWorkspace(),
            loadError: readErrorMessage(caught),
          });
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [projectId, token]);

  return {
    ...workspace,
    isLoading,
    reload,
  };
}

async function loadProjectWorkspace(
  token: string,
  projectId: string,
): Promise<ProjectWorkspace> {
  const [
    projectResult,
    dependencyResult,
    findingResult,
    scanResult,
    memberResult,
    auditResult,
  ] = await Promise.allSettled([
    getProject(token, projectId),
    listDependencies(token, projectId),
    listFindings(token, projectId),
    listScans(token, projectId),
    listContributors(token, projectId),
    listAuditLogs(token, projectId),
  ]);

  if (projectResult.status === "rejected") {
    throw projectResult.reason;
  }

  return {
    project: projectResult.value,
    dependencies: valueOrEmpty(dependencyResult),
    findings: valueOrEmpty(findingResult),
    scans: valueOrEmpty(scanResult),
    members: valueOrEmpty(memberResult),
    auditLogs: valueOrEmpty(auditResult),
    loadError: firstRejectedMessage([
      dependencyResult,
      findingResult,
      scanResult,
      memberResult,
      auditResult,
    ]),
  };
}

function valueOrEmpty<T>(result: PromiseSettledResult<T[]>): T[] {
  return result.status === "fulfilled" ? result.value : [];
}

function firstRejectedMessage(
  results: Array<PromiseSettledResult<unknown>>,
): string {
  const rejected = results.find((result) => result.status === "rejected");
  return rejected?.status === "rejected" ? readErrorMessage(rejected.reason) : "";
}

function emptyWorkspace(): ProjectWorkspace {
  return {
    project: null,
    dependencies: [],
    findings: [],
    scans: [],
    members: [],
    auditLogs: [],
    loadError: "",
  };
}
