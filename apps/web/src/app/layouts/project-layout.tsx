import { NavLink, Outlet, useLocation } from "react-router-dom";
import { projectPath, projectSectionPath } from "@/app/config/routes";
import { PROJECT_NAV_STRINGS } from "@/pages/projects/projectWorkspace/projectWorkspaceConstants";
import { Badge } from "@/components/ui/badge";
import { QueryError } from "@/components/shared/query-error";
import { PageLoading } from "@/components/shared/page-loading";
import { useProjectWorkspace } from "@/features/projects/hooks/use-project-workspace";
import { cn } from "@/lib/cn";
import { useDocumentTitle } from "@/lib/document-title";

const sections = [
  { path: "", label: PROJECT_NAV_STRINGS.overview },
  { path: "dependencies", label: PROJECT_NAV_STRINGS.dependencies },
  { path: "findings", label: PROJECT_NAV_STRINGS.findings },
  { path: "scans", label: PROJECT_NAV_STRINGS.scans },
  { path: "members", label: PROJECT_NAV_STRINGS.members },
  { path: "audit", label: PROJECT_NAV_STRINGS.audit },
  { path: "manifest", label: PROJECT_NAV_STRINGS.manifest },
  { path: "settings", label: PROJECT_NAV_STRINGS.settings },
] as const;

export function ProjectLayout() {
  const workspace = useProjectWorkspace();
  const location = useLocation();
  const projectName = workspace.projectQuery.data?.name;
  useDocumentTitle(
    projectName
      ? `${sectionTitle(location.pathname)} · ${projectName}`
      : PROJECT_NAV_STRINGS.overview,
  );

  if (workspace.projectQuery.isLoading || workspace.membersQuery.isLoading) {
    return <PageLoading />;
  }

  if (workspace.projectQuery.isError) {
    return (
      <QueryError
        error={workspace.projectQuery.error}
        onRetry={() => void workspace.projectQuery.refetch()}
      />
    );
  }

  if (workspace.membersQuery.isError) {
    return (
      <QueryError
        error={workspace.membersQuery.error}
        onRetry={() => void workspace.membersQuery.refetch()}
      />
    );
  }

  const project = workspace.projectQuery.data;
  if (!project) {
    return <PageLoading />;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">{project.name}</h1>
        {project.archived ? <Badge>{PROJECT_NAV_STRINGS.archived}</Badge> : null}
      </div>
      <nav className="flex flex-wrap gap-2" aria-label={PROJECT_NAV_STRINGS.sections}>
        {sections.map((section) => (
          <NavLink
            key={section.label}
            to={
              section.path
                ? projectSectionPath(workspace.projectId, section.path)
                : projectPath(workspace.projectId)
            }
            end={section.path === ""}
            className={({ isActive }) =>
              cn(
                "rounded-md px-3 py-1.5 text-sm",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "bg-surface text-foreground hover:bg-surface-muted",
              )
            }
          >
            {section.label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  );
}

function sectionTitle(pathname: string): string {
  const section = sections.find((candidate) =>
    candidate.path ? pathname.endsWith(`/${candidate.path}`) : false,
  );
  return section?.label ?? PROJECT_NAV_STRINGS.overview;
}
