import { MemberRole } from "@sscs/shared";
import { FIELD_STRINGS, ROLE_STRINGS } from "@/app/config/strings";
import { EmptyState } from "@/components/shared/empty-state";
import { FormField } from "@/components/shared/form-field";
import { PageLoading } from "@/components/shared/page-loading";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { QueryError } from "@/components/shared/query-error";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { formatDateTime } from "@/lib/format-date-time";
import { useProjectMembers } from "./projectMembers.ts";
import { PROJECT_MEMBERS_STRINGS } from "./projectMembersConstants.ts";
import { projectMembersStyles } from "./projectMembersStyles.ts";

export function ProjectMembers() {
  const members = useProjectMembers();

  if (members.membersQuery.isLoading) {
    return <PageLoading />;
  }

  if (members.membersQuery.isError) {
    return (
      <QueryError
        error={members.membersQuery.error}
        onRetry={() => void members.membersQuery.refetch()}
      />
    );
  }

  const page = members.membersQuery.data;
  if (!page) {
    return <PageLoading />;
  }

  return (
    <div className={projectMembersStyles.page}>
      <div>
        <h2 className="text-lg font-semibold">{PROJECT_MEMBERS_STRINGS.title}</h2>
        <p className="mt-1 text-sm text-muted">{PROJECT_MEMBERS_STRINGS.description}</p>
      </div>
      {members.actionError ? <Alert tone="danger">{members.actionError}</Alert> : null}
      {members.infoMessage ? <Alert tone="success">{members.infoMessage}</Alert> : null}
      {members.isOwner && !members.isArchived ? (
        <Card>
          <h3 className="text-base font-semibold">{PROJECT_MEMBERS_STRINGS.inviteKey}</h3>
          {members.inviteKeyQuery.data ? (
            <>
              <div className={projectMembersStyles.keyRow}>
                <p className={projectMembersStyles.key} tabIndex={0}>
                  {members.inviteKeyQuery.data.inviteKey}
                </p>
                <Button variant="outline" onClick={() => void members.copyInviteKey()}>
                  {members.copyLabel}
                </Button>
                {members.canMutate ? (
                  <Button
                    variant="outline"
                    disabled={members.isRotating}
                    onClick={() => void members.rotateKey()}
                  >
                    {members.isRotating
                      ? PROJECT_MEMBERS_STRINGS.rotating
                      : PROJECT_MEMBERS_STRINGS.rotate}
                  </Button>
                ) : null}
              </div>
              <p className="mt-2 text-sm text-muted">
                {PROJECT_MEMBERS_STRINGS.expires}{" "}
                {formatDateTime(members.inviteKeyQuery.data.expiresAt)}
              </p>
            </>
          ) : members.inviteKeyQuery.isError ? (
            <QueryError
              error={members.inviteKeyQuery.error}
              onRetry={() => void members.inviteKeyQuery.refetch()}
            />
          ) : (
            <PageLoading />
          )}
        </Card>
      ) : null}
      {members.canMutate ? (
        <Card>
          <form
            className={projectMembersStyles.form}
            onSubmit={members.form.handleSubmit(members.submitInvite)}
            noValidate
          >
            <FormField
              id="email"
              label={FIELD_STRINGS.email}
              error={members.form.formState.errors.email?.message}
              required
            >
              <Input id="email" type="email" {...members.form.register("email")} />
            </FormField>
            <Button type="submit" disabled={members.isInviting}>
              {members.isInviting ? (
                <>
                  <Spinner label={PROJECT_MEMBERS_STRINGS.inviting} />
                  {PROJECT_MEMBERS_STRINGS.invitingProgress}
                </>
              ) : (
                PROJECT_MEMBERS_STRINGS.invite
              )}
            </Button>
          </form>
        </Card>
      ) : null}
      {page.items.length === 0 ? (
        <EmptyState
          title={PROJECT_MEMBERS_STRINGS.emptyTitle}
          description={PROJECT_MEMBERS_STRINGS.emptyDescription}
        />
      ) : (
        <ul className={projectMembersStyles.list}>
          {page.items.map((member) => (
            <li key={member.userId} className={projectMembersStyles.item}>
              <div>
                <p className="font-medium">{member.name}</p>
                <p className="text-sm text-muted">{member.email}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge>{ROLE_STRINGS[member.role]}</Badge>
                {members.canMutate && member.role !== MemberRole.OWNER ? (
                  <Button
                    variant="outline"
                    onClick={() => void members.removeMember(member.userId)}
                  >
                    {PROJECT_MEMBERS_STRINGS.remove}
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
      <PaginationBar
        page={page.page}
        limit={page.limit}
        total={page.total}
        onPageChange={members.setPage}
      />
    </div>
  );
}
