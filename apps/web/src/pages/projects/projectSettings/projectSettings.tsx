import { ACTION_STRINGS, FIELD_STRINGS } from "@/app/config/strings";
import { FormField } from "@/components/shared/form-field";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useProjectSettings } from "./projectSettings.ts";
import { PROJECT_SETTINGS_STRINGS } from "./projectSettingsConstants.ts";
import { projectSettingsStyles } from "./projectSettingsStyles.ts";

export function ProjectSettings() {
  const settings = useProjectSettings();

  return (
    <div className={projectSettingsStyles.page}>
      <div>
        <h2 className="text-lg font-semibold">{PROJECT_SETTINGS_STRINGS.title}</h2>
        <p className="mt-1 text-sm text-muted">{PROJECT_SETTINGS_STRINGS.description}</p>
      </div>
      {settings.formError ? <Alert tone="danger">{settings.formError}</Alert> : null}
      {!settings.isOwner ? (
        <Alert tone="info">{PROJECT_SETTINGS_STRINGS.ownerOnly}</Alert>
      ) : null}
      {settings.isArchived ? (
        <Alert tone="info">{PROJECT_SETTINGS_STRINGS.archived}</Alert>
      ) : null}
      {settings.canMutate ? (
        <>
          <Card>
            <form
              className={projectSettingsStyles.form}
              onSubmit={settings.form.handleSubmit(settings.submitRename)}
              noValidate
            >
              <FormField
                id="name"
                label={FIELD_STRINGS.projectName}
                error={settings.form.formState.errors.name?.message}
                required
              >
                <Input id="name" {...settings.form.register("name")} />
              </FormField>
              <Button type="submit" disabled={settings.isRenaming}>
                {settings.isRenaming ? (
                  <>
                    <Spinner label={PROJECT_SETTINGS_STRINGS.renaming} />
                    {PROJECT_SETTINGS_STRINGS.renamingProgress}
                  </>
                ) : (
                  PROJECT_SETTINGS_STRINGS.rename
                )}
              </Button>
            </form>
          </Card>
          <Card>
            <h3 className="text-base font-semibold">
              {PROJECT_SETTINGS_STRINGS.archive}
            </h3>
            <p className={projectSettingsStyles.hint}>
              {PROJECT_SETTINGS_STRINGS.archiveHint}
            </p>
            <div className={projectSettingsStyles.actions}>
              <Button
                variant="outline"
                disabled={settings.isArchiving}
                onClick={() => void settings.archive()}
              >
                {settings.isArchiving
                  ? PROJECT_SETTINGS_STRINGS.archiving
                  : PROJECT_SETTINGS_STRINGS.archive}
              </Button>
            </div>
          </Card>
        </>
      ) : null}
      <Dialog open={settings.isDeleteOpen} onOpenChange={settings.setIsDeleteOpen}>
        {settings.isOwner ? (
          <Card>
            <h3 className="text-base font-semibold">{PROJECT_SETTINGS_STRINGS.delete}</h3>
            <p className={projectSettingsStyles.hint}>
              {PROJECT_SETTINGS_STRINGS.deleteHint}
            </p>
            <div className={projectSettingsStyles.actions}>
              <DialogTrigger asChild>
                <Button variant="danger">{PROJECT_SETTINGS_STRINGS.delete}</Button>
              </DialogTrigger>
            </div>
          </Card>
        ) : null}
        <DialogContent>
          <DialogTitle>{PROJECT_SETTINGS_STRINGS.deleteTitle}</DialogTitle>
          <DialogDescription>
            {PROJECT_SETTINGS_STRINGS.deleteDescription}
          </DialogDescription>
          <div className={projectSettingsStyles.dialogActions}>
            <Button variant="outline" onClick={() => settings.setIsDeleteOpen(false)}>
              {ACTION_STRINGS.cancel}
            </Button>
            <Button
              variant="danger"
              disabled={settings.isDeleting}
              onClick={() => void settings.confirmDelete()}
            >
              {PROJECT_SETTINGS_STRINGS.delete}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
