import { AUDIT_ACTION_STRINGS } from "@/app/config/strings";
import { EmptyState } from "@/components/shared/empty-state";
import { PageLoading } from "@/components/shared/page-loading";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { QueryError } from "@/components/shared/query-error";
import { formatDateTime } from "@/lib/format-date-time";
import { useProjectAudit } from "./projectAudit.ts";
import { PROJECT_AUDIT_STRINGS } from "./projectAuditConstants.ts";
import { projectAuditStyles } from "./projectAuditStyles.ts";

export function ProjectAudit() {
  const audit = useProjectAudit();

  if (audit.auditQuery.isLoading) {
    return <PageLoading />;
  }

  if (audit.auditQuery.isError) {
    return (
      <QueryError
        error={audit.auditQuery.error}
        onRetry={() => void audit.auditQuery.refetch()}
      />
    );
  }

  const page = audit.auditQuery.data;
  if (!page) {
    return <PageLoading />;
  }

  const members = audit.membersQuery.data?.items ?? [];

  return (
    <div className={projectAuditStyles.page}>
      <div>
        <h2 className="text-lg font-semibold">{PROJECT_AUDIT_STRINGS.title}</h2>
        <p className="mt-1 text-sm text-muted">{PROJECT_AUDIT_STRINGS.description}</p>
      </div>
      {page.items.length === 0 ? (
        <EmptyState
          title={PROJECT_AUDIT_STRINGS.emptyTitle}
          description={PROJECT_AUDIT_STRINGS.emptyDescription}
        />
      ) : (
        <ul className={projectAuditStyles.list}>
          {page.items.map((entry) => {
            const actor = members.find((member) => member.userId === entry.actorId);
            const actionLabel =
              entry.action in AUDIT_ACTION_STRINGS
                ? AUDIT_ACTION_STRINGS[entry.action as keyof typeof AUDIT_ACTION_STRINGS]
                : entry.action;
            return (
              <li key={entry.id} className={projectAuditStyles.item}>
                <p className="font-medium">{actionLabel}</p>
                <p className={projectAuditStyles.meta}>
                  {actor?.name ?? PROJECT_AUDIT_STRINGS.unknownActor} ·{" "}
                  {formatDateTime(entry.createdAt)}
                </p>
              </li>
            );
          })}
        </ul>
      )}
      <PaginationBar
        page={page.page}
        limit={page.limit}
        total={page.total}
        onPageChange={audit.setPage}
      />
    </div>
  );
}
