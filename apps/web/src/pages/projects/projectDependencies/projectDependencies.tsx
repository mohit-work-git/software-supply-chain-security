import { SCOPE_STRINGS } from "@/app/config/strings";
import { EmptyState } from "@/components/shared/empty-state";
import { PageLoading } from "@/components/shared/page-loading";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { QueryError } from "@/components/shared/query-error";
import { Badge } from "@/components/ui/badge";
import { useProjectDependencies } from "./projectDependencies.ts";
import { PROJECT_DEPENDENCIES_STRINGS } from "./projectDependenciesConstants.ts";
import { projectDependenciesStyles } from "./projectDependenciesStyles.ts";

export function ProjectDependencies() {
  const { setPage, dependenciesQuery } = useProjectDependencies();

  if (dependenciesQuery.isLoading) {
    return <PageLoading />;
  }

  if (dependenciesQuery.isError) {
    return (
      <QueryError
        error={dependenciesQuery.error}
        onRetry={() => void dependenciesQuery.refetch()}
      />
    );
  }

  const dependencies = dependenciesQuery.data;
  if (!dependencies) {
    return <PageLoading />;
  }

  return (
    <div className={projectDependenciesStyles.page}>
      <div>
        <h2 className="text-lg font-semibold">{PROJECT_DEPENDENCIES_STRINGS.title}</h2>
        <p className="mt-1 text-sm text-muted">
          {PROJECT_DEPENDENCIES_STRINGS.description}
        </p>
      </div>
      {dependencies.items.length === 0 ? (
        <EmptyState
          title={PROJECT_DEPENDENCIES_STRINGS.emptyTitle}
          description={PROJECT_DEPENDENCIES_STRINGS.emptyDescription}
        />
      ) : (
        <>
          <p className={projectDependenciesStyles.scrollHint}>
            {PROJECT_DEPENDENCIES_STRINGS.scrollHint}
          </p>
          <div className={projectDependenciesStyles.tableWrap}>
            <table className={projectDependenciesStyles.table}>
              <thead className={projectDependenciesStyles.head}>
                <tr>
                  <th className={projectDependenciesStyles.cell}>
                    {PROJECT_DEPENDENCIES_STRINGS.packageName}
                  </th>
                  <th className={projectDependenciesStyles.cell}>
                    {PROJECT_DEPENDENCIES_STRINGS.version}
                  </th>
                  <th className={projectDependenciesStyles.cell}>
                    {PROJECT_DEPENDENCIES_STRINGS.range}
                  </th>
                  <th className={projectDependenciesStyles.cell}>
                    {PROJECT_DEPENDENCIES_STRINGS.scope}
                  </th>
                  <th className={projectDependenciesStyles.cell}>
                    {PROJECT_DEPENDENCIES_STRINGS.status}
                  </th>
                </tr>
              </thead>
              <tbody>
                {dependencies.items.map((dependency) => (
                  <tr key={dependency.id} className="border-t border-border">
                    <td className={projectDependenciesStyles.cell}>
                      {dependency.packageName}
                    </td>
                    <td className={projectDependenciesStyles.cell}>
                      {dependency.resolvedVersion ??
                        PROJECT_DEPENDENCIES_STRINGS.unresolved}
                    </td>
                    <td className={projectDependenciesStyles.cell}>
                      {dependency.declaredRange}
                    </td>
                    <td className={projectDependenciesStyles.cell}>
                      {SCOPE_STRINGS[dependency.scope]}
                    </td>
                    <td className={projectDependenciesStyles.cell}>
                      <Badge
                        tone={
                          dependency.resolutionStatus === "RESOLVED"
                            ? "success"
                            : "warning"
                        }
                      >
                        {dependency.resolutionStatus === "RESOLVED"
                          ? PROJECT_DEPENDENCIES_STRINGS.resolved
                          : PROJECT_DEPENDENCIES_STRINGS.unresolved}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <PaginationBar
        page={dependencies.page}
        limit={dependencies.limit}
        total={dependencies.total}
        onPageChange={setPage}
      />
    </div>
  );
}
