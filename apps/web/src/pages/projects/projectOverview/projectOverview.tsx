import { Link } from "react-router-dom";
import { projectSectionPath } from "@/app/config/routes";
import {
  PERMISSION_STRINGS,
  ROLE_STRINGS,
  SCAN_STATUS_STRINGS,
} from "@/app/config/strings";
import { PageLoading } from "@/components/shared/page-loading";
import { QueryError } from "@/components/shared/query-error";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatDateTime } from "@/lib/format-date-time";
import { useProjectOverview } from "./projectOverview.ts";
import { PROJECT_OVERVIEW_STRINGS } from "./projectOverviewConstants.ts";
import { projectOverviewStyles } from "./projectOverviewStyles.ts";

export function ProjectOverview() {
  const overview = useProjectOverview();
  const project = overview.projectQuery.data;

  if (overview.scansQuery.isLoading || !project) {
    return <PageLoading />;
  }

  if (overview.scansQuery.isError) {
    return (
      <QueryError
        error={overview.scansQuery.error}
        onRetry={() => void overview.scansQuery.refetch()}
      />
    );
  }

  return (
    <div className={projectOverviewStyles.page}>
      <div>
        <h2 className="text-lg font-semibold">{PROJECT_OVERVIEW_STRINGS.title}</h2>
        <p className="mt-1 text-sm text-muted">{PROJECT_OVERVIEW_STRINGS.description}</p>
      </div>
      <div className={projectOverviewStyles.grid}>
        <Card>
          <p className={projectOverviewStyles.label}>
            {PROJECT_OVERVIEW_STRINGS.permission}
          </p>
          <p className={projectOverviewStyles.value}>
            {PERMISSION_STRINGS[project.contributorPackagePermission]}
          </p>
        </Card>
        <Card>
          <p className={projectOverviewStyles.label}>{PROJECT_OVERVIEW_STRINGS.role}</p>
          <p className={projectOverviewStyles.value}>
            {overview.currentMember
              ? ROLE_STRINGS[overview.currentMember.role]
              : PROJECT_OVERVIEW_STRINGS.role}
          </p>
        </Card>
      </div>
      <Card>
        <h3 className="text-base font-semibold">{PROJECT_OVERVIEW_STRINGS.latestScan}</h3>
        {overview.latestScan ? (
          <div className="mt-3 flex flex-col gap-2 text-sm">
            <Badge tone={overview.latestScan.status === "SUCCESS" ? "success" : "danger"}>
              {SCAN_STATUS_STRINGS[overview.latestScan.status]}
            </Badge>
            <p>
              {PROJECT_OVERVIEW_STRINGS.started}{" "}
              {formatDateTime(overview.latestScan.startedAt)}
            </p>
            <p>
              {PROJECT_OVERVIEW_STRINGS.queried}: {overview.latestScan.queried}
            </p>
            <p>
              {PROJECT_OVERVIEW_STRINGS.newFindings}: {overview.latestScan.newFindings}
            </p>
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted">{PROJECT_OVERVIEW_STRINGS.noScan}</p>
        )}
      </Card>
      <div className={projectOverviewStyles.actions}>
        <Button asChild variant="outline">
          <Link to={projectSectionPath(overview.projectId, "findings")}>
            {PROJECT_OVERVIEW_STRINGS.viewFindings}
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link to={projectSectionPath(overview.projectId, "dependencies")}>
            {PROJECT_OVERVIEW_STRINGS.viewDependencies}
          </Link>
        </Button>
      </div>
    </div>
  );
}
