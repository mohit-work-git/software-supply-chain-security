import { Link } from "react-router-dom";
import { APP_ROUTES, projectPath } from "@/app/config/routes";
import { PERMISSION_STRINGS } from "@/app/config/strings";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { PageLoading } from "@/components/shared/page-loading";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { QueryError } from "@/components/shared/query-error";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format-date-time";
import { useProjectList } from "./projectList.ts";
import { PROJECT_LIST_STRINGS } from "./projectListConstants.ts";
import { projectListStyles } from "./projectListStyles.ts";

export function ProjectList() {
  const { setPage, projectsQuery } = useProjectList();

  if (projectsQuery.isLoading) {
    return <PageLoading />;
  }

  if (projectsQuery.isError) {
    return (
      <QueryError
        error={projectsQuery.error}
        onRetry={() => void projectsQuery.refetch()}
      />
    );
  }

  const projects = projectsQuery.data;
  if (!projects) {
    return <PageLoading />;
  }

  return (
    <div className={projectListStyles.page}>
      <PageHeader
        title={PROJECT_LIST_STRINGS.title}
        description={PROJECT_LIST_STRINGS.description}
        actions={
          <>
            <Button asChild>
              <Link to={APP_ROUTES.createProject}>{PROJECT_LIST_STRINGS.create}</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to={APP_ROUTES.importProject}>
                {PROJECT_LIST_STRINGS.importManifest}
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to={APP_ROUTES.joinProject}>{PROJECT_LIST_STRINGS.join}</Link>
            </Button>
          </>
        }
      />
      {projects.items.length === 0 ? (
        <EmptyState
          title={PROJECT_LIST_STRINGS.emptyTitle}
          description={PROJECT_LIST_STRINGS.emptyDescription}
        />
      ) : (
        <ul className={projectListStyles.list}>
          {projects.items.map((project) => (
            <li key={project.id}>
              <Link className={projectListStyles.item} to={projectPath(project.id)}>
                <div>
                  <p className={projectListStyles.name}>{project.name}</p>
                  <p className={projectListStyles.meta}>
                    {PERMISSION_STRINGS[project.contributorPackagePermission]} ·{" "}
                    {PROJECT_LIST_STRINGS.updated} {formatDateTime(project.updatedAt)}
                  </p>
                </div>
                {project.archived ? <Badge>{PROJECT_LIST_STRINGS.archived}</Badge> : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <PaginationBar
        page={projects.page}
        limit={projects.limit}
        total={projects.total}
        onPageChange={setPage}
      />
    </div>
  );
}
