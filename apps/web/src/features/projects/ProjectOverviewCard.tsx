import { useState, type FormEvent } from "react";
import type { ProjectDto } from "@sscs/shared";
import {
  archiveProject,
  deleteProject,
  renameProject,
} from "../../api/project-api";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { StatusBanner } from "../../components/StatusBanner";
import { useConfirmDialog } from "../../hooks/use-confirm-dialog";
import { useStatus } from "../../hooks/use-status";
import { permissionLabel } from "../../lib/labels";

type ProjectOverviewCardProps = {
  token: string;
  projectId: string;
  project: ProjectDto | null;
  canManageProject: boolean;
  onChanged: () => Promise<void>;
  onDeleted: () => void;
};

export function ProjectOverviewCard({
  token,
  projectId,
  project,
  canManageProject,
  onChanged,
  onDeleted,
}: ProjectOverviewCardProps) {
  const [draftName, setDraftName] = useState<string | null>(null);
  const rename = draftName ?? project?.name ?? "";
  const { error, message, isBusy, setMessage, run } = useStatus();
  const confirm = useConfirmDialog();

  function handleRename(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      await renameProject(token, projectId, rename);
      setMessage("Project renamed");
      await onChanged();
    });
  }

  async function handleDelete() {
    const confirmed = await confirm.ask(
      "Delete project",
      "This removes the project and its findings.",
      "Delete project",
    );
    if (!confirmed) {
      return;
    }

    void run(async () => {
      await deleteProject(token, projectId);
      onDeleted();
    });
  }

  return (
    <Card
      title={canManageProject ? "Project settings" : "Project details"}
      description={
        project
          ? permissionLabel(project.contributorPackagePermission)
          : "Loading project…"
      }
      actions={project?.archived ? <Badge>Archived</Badge> : null}
    >
      {canManageProject ? (
        <>
          <form className="inline-form" onSubmit={handleRename}>
            <input
              value={rename}
              onChange={(event) => setDraftName(event.target.value)}
              aria-label="Project name"
              required
            />
            <Button type="submit" variant="secondary" isBusy={isBusy}>
              Rename
            </Button>
          </form>
          <div className="button-row">
            <Button
              variant="secondary"
              isBusy={isBusy}
              onClick={() =>
                void run(async () => {
                  await archiveProject(token, projectId);
                  setMessage("Project archived");
                  await onChanged();
                })
              }
            >
              Archive
            </Button>
            <Button variant="danger" isBusy={isBusy} onClick={() => void handleDelete()}>
              Delete
            </Button>
          </div>
        </>
      ) : (
        <p>
          {project
            ? `${project.name} · ${project.ecosystem}`
            : "Project details are unavailable."}
        </p>
      )}
      <StatusBanner message={error} tone="error" />
      <StatusBanner message={message} tone="success" />
      {confirm.pending ? (
        <ConfirmDialog
          title={confirm.pending.title}
          description={confirm.pending.description}
          confirmLabel={confirm.pending.confirmLabel}
          onConfirm={confirm.confirm}
          onCancel={confirm.cancel}
        />
      ) : null}
    </Card>
  );
}
