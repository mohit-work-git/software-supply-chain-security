import { FindingStatus } from "@sscs/shared";
import {
  ACTION_STRINGS,
  FIELD_STRINGS,
  FINDING_STATUS_STRINGS,
  SCOPE_STRINGS,
} from "@/app/config/strings";
import { EmptyState } from "@/components/shared/empty-state";
import { FormField } from "@/components/shared/form-field";
import { PageLoading } from "@/components/shared/page-loading";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { QueryError } from "@/components/shared/query-error";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { FindingExplanation } from "./findingExplanation.tsx";
import { useProjectFindings } from "./projectFindings.ts";
import { PROJECT_FINDINGS_STRINGS } from "./projectFindingsConstants.ts";
import { projectFindingsStyles } from "./projectFindingsStyles.ts";

export function ProjectFindings() {
  const findings = useProjectFindings();

  if (findings.findingsQuery.isLoading) {
    return <PageLoading />;
  }

  if (findings.findingsQuery.isError) {
    return (
      <QueryError
        error={findings.findingsQuery.error}
        onRetry={() => void findings.findingsQuery.refetch()}
      />
    );
  }

  const page = findings.findingsQuery.data;
  if (!page) {
    return <PageLoading />;
  }

  return (
    <div className={projectFindingsStyles.page}>
      <div>
        <h2 className="text-lg font-semibold">{PROJECT_FINDINGS_STRINGS.title}</h2>
        <p className="mt-1 text-sm text-muted">{PROJECT_FINDINGS_STRINGS.description}</p>
        <p className="mt-1 text-sm text-muted">{PROJECT_FINDINGS_STRINGS.aiPrivacy}</p>
      </div>
      <form
        className={projectFindingsStyles.filters}
        onSubmit={(event) => {
          event.preventDefault();
          findings.applyFilters();
        }}
      >
        <FormField id="status" label={FIELD_STRINGS.status}>
          <Select
            id="status"
            value={findings.status}
            onChange={(event) => findings.setStatus(event.target.value)}
          >
            <option value="">{PROJECT_FINDINGS_STRINGS.anyStatus}</option>
            {Object.values(FindingStatus).map((status) => (
              <option key={status} value={status}>
                {FINDING_STATUS_STRINGS[status]}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField id="scope" label={FIELD_STRINGS.scope}>
          <Select
            id="scope"
            value={findings.scope}
            onChange={(event) => findings.setScope(event.target.value)}
          >
            <option value="">{PROJECT_FINDINGS_STRINGS.anyScope}</option>
            <option value="PROD">{SCOPE_STRINGS.PROD}</option>
            <option value="DEV">{SCOPE_STRINGS.DEV}</option>
          </Select>
        </FormField>
        <FormField id="packageName" label={FIELD_STRINGS.packageName}>
          <Input
            id="packageName"
            value={findings.packageName}
            onChange={(event) => findings.setPackageName(event.target.value)}
          />
        </FormField>
        <div className="flex items-end gap-2">
          <Button type="submit">{ACTION_STRINGS.applyFilters}</Button>
          <Button type="button" variant="outline" onClick={findings.clearFilters}>
            {ACTION_STRINGS.clearFilters}
          </Button>
        </div>
      </form>
      {findings.actionError ? <Alert tone="danger">{findings.actionError}</Alert> : null}
      {page.items.length === 0 ? (
        <EmptyState
          title={PROJECT_FINDINGS_STRINGS.emptyTitle}
          description={PROJECT_FINDINGS_STRINGS.emptyDescription}
        />
      ) : (
        <ul className={projectFindingsStyles.list}>
          {page.items.map((finding) => (
            <li key={finding.id} className={projectFindingsStyles.item}>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">{finding.packageName}</p>
                <Badge>{FINDING_STATUS_STRINGS[finding.status]}</Badge>
                <Badge tone="warning">
                  {finding.severity ?? PROJECT_FINDINGS_STRINGS.unknownSeverity}
                </Badge>
              </div>
              <p className="mt-2 text-sm">
                <span className="font-medium">
                  {PROJECT_FINDINGS_STRINGS.explanation}:{" "}
                </span>
                {finding.summary}
              </p>
              <p className={projectFindingsStyles.meta}>
                {finding.osvId} · {PROJECT_FINDINGS_STRINGS.installed}{" "}
                {finding.installedVersion}
                {finding.fixedVersion
                  ? ` · ${PROJECT_FINDINGS_STRINGS.fixedIn} ${finding.fixedVersion}`
                  : ""}
              </p>
              <FindingExplanation
                key={`${finding.id}:${finding.installedVersion}`}
                findingId={finding.id}
              />
              {findings.canMutate && finding.status === FindingStatus.OPEN ? (
                <div className={projectFindingsStyles.actions}>
                  <Button
                    variant="outline"
                    disabled={findings.isUpdating}
                    onClick={() =>
                      void findings.changeFindingStatus(finding.id, "IGNORED")
                    }
                  >
                    {PROJECT_FINDINGS_STRINGS.ignore}
                  </Button>
                  <Button
                    disabled={findings.isUpdating}
                    onClick={() => void findings.changeFindingStatus(finding.id, "FIXED")}
                  >
                    {PROJECT_FINDINGS_STRINGS.markFixed}
                  </Button>
                </div>
              ) : null}
              {findings.canMutate &&
              (finding.status === FindingStatus.FIXED ||
                finding.status === FindingStatus.IGNORED) ? (
                <div className={projectFindingsStyles.actions}>
                  <Button
                    variant="outline"
                    disabled={findings.isUpdating}
                    onClick={() => void findings.changeFindingStatus(finding.id, "OPEN")}
                  >
                    {PROJECT_FINDINGS_STRINGS.reopen}
                  </Button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      <PaginationBar
        page={page.page}
        limit={page.limit}
        total={page.total}
        onPageChange={findings.setPage}
      />
    </div>
  );
}
