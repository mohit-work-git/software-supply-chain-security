import { SCAN_STATUS_STRINGS } from "@/app/config/strings";
import { EmptyState } from "@/components/shared/empty-state";
import { PageLoading } from "@/components/shared/page-loading";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { QueryError } from "@/components/shared/query-error";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { formatDateTime } from "@/lib/format-date-time";
import { useProjectScans } from "./projectScans.ts";
import { PROJECT_SCANS_STRINGS } from "./projectScansConstants.ts";
import { projectScansStyles } from "./projectScansStyles.ts";

export function ProjectScans() {
  const scans = useProjectScans();

  if (scans.scansQuery.isLoading) {
    return <PageLoading />;
  }

  if (scans.scansQuery.isError) {
    return (
      <QueryError
        error={scans.scansQuery.error}
        onRetry={() => void scans.scansQuery.refetch()}
      />
    );
  }

  const page = scans.scansQuery.data;
  if (!page) {
    return <PageLoading />;
  }

  return (
    <div className={projectScansStyles.page}>
      <div className={projectScansStyles.header}>
        <div>
          <h2 className="text-lg font-semibold">{PROJECT_SCANS_STRINGS.title}</h2>
          <p className="mt-1 text-sm text-muted">{PROJECT_SCANS_STRINGS.description}</p>
        </div>
        {scans.canMutate ? (
          <Button disabled={scans.isScanning} onClick={() => void scans.runScan()}>
            {scans.isScanning ? (
              <>
                <Spinner label={PROJECT_SCANS_STRINGS.starting} />
                {PROJECT_SCANS_STRINGS.startingProgress}
              </>
            ) : (
              PROJECT_SCANS_STRINGS.start
            )}
          </Button>
        ) : null}
      </div>
      {scans.actionError ? <Alert tone="danger">{scans.actionError}</Alert> : null}
      {page.items.length === 0 ? (
        <EmptyState
          title={PROJECT_SCANS_STRINGS.emptyTitle}
          description={PROJECT_SCANS_STRINGS.emptyDescription}
        />
      ) : (
        <ul className={projectScansStyles.list}>
          {page.items.map((scan) => (
            <li key={scan.id} className={projectScansStyles.item}>
              <Badge tone={scan.status === "SUCCESS" ? "success" : "danger"}>
                {SCAN_STATUS_STRINGS[scan.status]}
              </Badge>
              <p className={projectScansStyles.meta}>{formatDateTime(scan.startedAt)}</p>
              <p className={projectScansStyles.meta}>
                {PROJECT_SCANS_STRINGS.queried}: {scan.queried} ·{" "}
                {PROJECT_SCANS_STRINGS.newFindings}: {scan.newFindings}
              </p>
              {scan.error ? (
                <p className="mt-2 text-sm text-danger">{scan.error}</p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      <PaginationBar
        page={page.page}
        limit={page.limit}
        total={page.total}
        onPageChange={scans.setPage}
      />
    </div>
  );
}
