import { useState } from "react";
import { ContributorPackagePermission, FindingStatus } from "@sscs/shared";
import { startScan } from "../api/project-api";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { LoadingState } from "../components/LoadingState";
import { MetricStrip } from "../components/MetricStrip";
import { StatusBanner } from "../components/StatusBanner";
import { AuditLogCard } from "../features/projects/AuditLogCard";
import { ContributorCard } from "../features/projects/ContributorCard";
import { DependencyListCard } from "../features/projects/DependencyListCard";
import { FindingListCard } from "../features/projects/FindingListCard";
import { ManifestCard } from "../features/projects/ManifestCard";
import { ProjectOverviewCard } from "../features/projects/ProjectOverviewCard";
import { ScanHistoryCard } from "../features/projects/ScanHistoryCard";
import { useProjectWorkspace } from "../features/projects/use-project-workspace";
import { useStatus } from "../hooks/use-status";
import { permissionLabel, permissionTone } from "../lib/labels";

type ProjectSection = "overview" | "dependencies" | "findings" | "members" | "history";

const PROJECT_SECTIONS: Array<{ id: ProjectSection; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "findings", label: "Findings" },
  { id: "dependencies", label: "Dependencies" },
  { id: "members", label: "Members" },
  { id: "history", label: "History" },
];

type ProjectPageProps = {
  token: string;
  currentUserId: string;
  projectId: string;
  onBack: () => void;
};

export function ProjectPage({
  token,
  currentUserId,
  projectId,
  onBack,
}: ProjectPageProps) {
  const workspace = useProjectWorkspace(token, projectId);
  const [section, setSection] = useState<ProjectSection>("overview");
  const scanStatus = useStatus();
  const owner = workspace.members.find((member) => member.role === "OWNER");
  const viewer = workspace.members.find((member) => member.userId === currentUserId);
  const canManageProject = viewer?.role === "OWNER";
  const contributorCount = workspace.members.filter(
    (member) => member.role === "CONTRIBUTOR",
  ).length;
  const openFindingCount = workspace.findings.filter(
    (finding) => finding.status === FindingStatus.OPEN,
  ).length;
  const canUpdateDependencies =
    canManageProject ||
    workspace.project?.contributorPackagePermission !==
      ContributorPackagePermission.CANNOT_MODIFY;

  return (
    <section className="stack">
      <Button variant="link" onClick={onBack}>
        Back to projects
      </Button>
      <div className="workspace-shell">
        <div className="workspace-header">
          <div className="workspace-title">
            <p className="page-kicker">Project</p>
            <h1>{workspace.project?.name ?? "Project"}</h1>
            <p className="muted">
              {workspace.project ? (
                <>
                  <span
                    className={`permission-chip ${permissionTone(workspace.project.contributorPackagePermission)}`}
                  >
                    {permissionLabel(workspace.project.contributorPackagePermission)}
                  </span>
                  {owner ? ` · Owner ${owner.email}` : ""}
                </>
              ) : (
                "Loading project…"
              )}
            </p>
          </div>
          <div className="page-actions">
            {workspace.project?.archived ? <Badge>Archived</Badge> : null}
            {canManageProject ? (
              <Button
                isBusy={scanStatus.isBusy}
                busyLabel="Scanning…"
                onClick={() =>
                  void scanStatus.run(async () => {
                    const result = await startScan(token, projectId);
                    scanStatus.setMessage(
                      `Scan ${result.status}: ${result.newFindings} new findings`,
                    );
                    await workspace.reload();
                  })
                }
              >
                Scan now
              </Button>
            ) : null}
          </div>
        </div>
        <div className="workspace-body stack">
          <MetricStrip
            items={[
              { label: "Open findings", value: String(openFindingCount), tone: "findings" },
              {
                label: "Dependencies",
                value: String(workspace.dependencies.length),
                tone: "deps",
              },
              {
                label: "Members",
                value: String(workspace.members.length),
                tone: "members",
              },
              {
                label: "Contributors",
                value: String(contributorCount),
                tone: "alerts",
              },
            ]}
          />
          <StatusBanner message={scanStatus.error} tone="error" />
          <StatusBanner message={scanStatus.message} tone="success" />
        </div>
        <div className="workspace-tabs" role="tablist" aria-label="Project sections">
          {PROJECT_SECTIONS.map((item) => (
            <Button
              key={item.id}
              variant="ghost"
              role="tab"
              aria-selected={section === item.id}
              className={
                section === item.id
                  ? "workspace-tab workspace-tab-active"
                  : "workspace-tab"
              }
              onClick={() => setSection(item.id)}
            >
              {item.label}
            </Button>
          ))}
        </div>
        <div className="workspace-body stack">
          {workspace.isLoading ? <LoadingState message="Loading project details…" /> : null}
          {!workspace.isLoading && section === "overview" ? (
            <>
              <FindingListCard
                token={token}
                findings={workspace.findings.filter(
                  (finding) => finding.status === FindingStatus.OPEN,
                )}
                canManageProject={canManageProject}
                onChanged={workspace.reload}
                title="Open findings"
              />
              <DependencyListCard dependencies={workspace.dependencies} />
              <ProjectOverviewCard
                token={token}
                projectId={projectId}
                project={workspace.project}
                canManageProject={canManageProject}
                onChanged={workspace.reload}
                onDeleted={onBack}
              />
            </>
          ) : null}
          {!workspace.isLoading && section === "dependencies" ? (
            <>
              <DependencyListCard dependencies={workspace.dependencies} />
              {canUpdateDependencies ? (
                <ManifestCard
                  token={token}
                  projectId={projectId}
                  onChanged={workspace.reload}
                />
              ) : null}
            </>
          ) : null}
          {!workspace.isLoading && section === "findings" ? (
            <FindingListCard
              token={token}
              findings={workspace.findings}
              canManageProject={canManageProject}
              onChanged={workspace.reload}
            />
          ) : null}
          {!workspace.isLoading && section === "members" ? (
            <ContributorCard
              token={token}
              projectId={projectId}
              members={workspace.members}
              canManageProject={canManageProject}
              onChanged={workspace.reload}
            />
          ) : null}
          {!workspace.isLoading && section === "history" ? (
            <>
              <ScanHistoryCard scans={workspace.scans} />
              <AuditLogCard auditLogs={workspace.auditLogs} />
            </>
          ) : null}
          <StatusBanner message={workspace.loadError} tone="error" />
        </div>
      </div>
    </section>
  );
}
