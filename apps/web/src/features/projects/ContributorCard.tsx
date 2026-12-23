import { useState, type FormEvent } from "react";
import type { ProjectMemberDto } from "@sscs/shared";
import {
  addContributor,
  emailInvite,
  getInviteKey,
  removeContributor,
  rotateInviteKey,
} from "../../api/project-api";
import type { InviteKey } from "../../api/types";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { EmptyState } from "../../components/EmptyState";
import { Field } from "../../components/Field";
import { StatusBanner } from "../../components/StatusBanner";
import { useConfirmDialog } from "../../hooks/use-confirm-dialog";
import { useStatus } from "../../hooks/use-status";
import { formatTimestamp, memberRoleLabel } from "../../lib/labels";

type ContributorCardProps = {
  token: string;
  projectId: string;
  members: ProjectMemberDto[];
  canManageProject: boolean;
  onChanged: () => Promise<void>;
};

export function ContributorCard({
  token,
  projectId,
  members,
  canManageProject,
  onChanged,
}: ContributorCardProps) {
  const [invite, setInvite] = useState<Pick<InviteKey, "inviteKey" | "expiresAt"> | null>(
    null,
  );
  const [inviteEmail, setInviteEmail] = useState("");
  const [contributorEmail, setContributorEmail] = useState("");
  const { error, message, isBusy, setMessage, run } = useStatus();
  const confirm = useConfirmDialog();
  const owner = members.find((member) => member.role === "OWNER");
  const contributors = members.filter((member) => member.role === "CONTRIBUTOR");

  function handleAddContributor(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      await addContributor(token, projectId, contributorEmail);
      setContributorEmail("");
      setMessage("Contributor added");
      await onChanged();
    });
  }

  function handleEmailInvite(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      const emailedInvite = await emailInvite(token, projectId, inviteEmail);
      setInviteEmail("");
      setInvite({
        inviteKey: emailedInvite.inviteKey,
        expiresAt: emailedInvite.expiresAt,
      });
      setMessage("Invite ready. Share the key if the email does not arrive.");
    });
  }

  async function handleRemove(member: ProjectMemberDto) {
    const confirmed = await confirm.ask(
      "Remove contributor",
      `Remove ${member.email} from this project?`,
      "Remove",
    );
    if (!confirmed) {
      return;
    }

    void run(async () => {
      await removeContributor(token, projectId, member.userId);
      setMessage("Contributor removed");
      await onChanged();
    });
  }

  async function handleRotateInvite() {
    const confirmed = await confirm.ask(
      "Rotate invite key",
      "The current invite key will stop working.",
      "Rotate key",
    );
    if (!confirmed) {
      return;
    }

    void run(async () => {
      setInvite(await rotateInviteKey(token, projectId));
      setMessage("Invite key rotated");
    });
  }

  return (
    <div className="stack">
      <Card title="Owner">
        {owner ? (
          <div className="item-body">
            <strong>{owner.email}</strong>
            <p>
              <Badge tone="success">{memberRoleLabel(owner.role)}</Badge>
            </p>
          </div>
        ) : (
          <EmptyState message="Owner details are unavailable." />
        )}
      </Card>
      <Card title="Contributors">
        {contributors.length === 0 ? (
          <EmptyState
            message={
              canManageProject
                ? "No contributors yet. Invite someone below."
                : "No contributors yet."
            }
          />
        ) : null}
        <ul className="item-list">
          {contributors.map((member) => (
            <li key={member.userId}>
              <div className="item-body">
                <strong>{member.email}</strong>
                <p>
                  <Badge tone="warning">{memberRoleLabel(member.role)}</Badge>
                </p>
              </div>
              {canManageProject ? (
                <Button
                  variant="danger"
                  isBusy={isBusy}
                  onClick={() => void handleRemove(member)}
                >
                  Remove
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      </Card>
      {canManageProject ? (
        <Card
          title="Invite a member"
          description="Add an existing user, share an invite key, or send an email invite."
        >
          <form className="inline-form" onSubmit={handleAddContributor}>
            <input
              type="email"
              placeholder="Contributor email"
              aria-label="Contributor email"
              value={contributorEmail}
              onChange={(event) => setContributorEmail(event.target.value)}
              required
            />
            <Button type="submit" isBusy={isBusy}>
              Add
            </Button>
          </form>
          <div className="button-row">
            <Button
              variant="secondary"
              isBusy={isBusy}
              onClick={() =>
                void run(async () => {
                  setInvite(await getInviteKey(token, projectId));
                })
              }
            >
              Show invite key
            </Button>
            <Button variant="secondary" isBusy={isBusy} onClick={() => void handleRotateInvite()}>
              Rotate invite key
            </Button>
          </div>
          {invite ? (
            <p className="invite-key">
              Invite key: <code>{invite.inviteKey}</code> · expires{" "}
              {formatTimestamp(invite.expiresAt)}
            </p>
          ) : null}
          <form className="auth-form" onSubmit={handleEmailInvite}>
            <Field label="Email invite">
              <input
                type="email"
                value={inviteEmail}
                onChange={(event) => setInviteEmail(event.target.value)}
                required
              />
            </Field>
            <div className="button-row">
              <Button type="submit" isBusy={isBusy}>
                Send invite
              </Button>
            </div>
          </form>
          <StatusBanner message={error} tone="error" />
          <StatusBanner message={message} tone="success" />
        </Card>
      ) : null}
      {confirm.pending ? (
        <ConfirmDialog
          title={confirm.pending.title}
          description={confirm.pending.description}
          confirmLabel={confirm.pending.confirmLabel}
          onConfirm={confirm.confirm}
          onCancel={confirm.cancel}
        />
      ) : null}
    </div>
  );
}
