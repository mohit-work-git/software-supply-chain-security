import { FIELD_STRINGS } from "@/app/config/strings";
import { FormField } from "@/components/shared/form-field";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useProjectManifest } from "./projectManifest.ts";
import { PROJECT_MANIFEST_STRINGS } from "./projectManifestConstants.ts";
import { projectManifestStyles } from "./projectManifestStyles.ts";

export function ProjectManifest() {
  const manifest = useProjectManifest();

  return (
    <div className={projectManifestStyles.page}>
      <div>
        <h2 className="text-lg font-semibold">{PROJECT_MANIFEST_STRINGS.title}</h2>
        <p className="mt-1 text-sm text-muted">{PROJECT_MANIFEST_STRINGS.description}</p>
      </div>
      {manifest.isArchived ? (
        <Alert tone="info">{PROJECT_MANIFEST_STRINGS.archived}</Alert>
      ) : null}
      {!manifest.canUpdateManifest && !manifest.isArchived ? (
        <Alert tone="info">{PROJECT_MANIFEST_STRINGS.blocked}</Alert>
      ) : null}
      {manifest.formError ? <Alert tone="danger">{manifest.formError}</Alert> : null}
      {manifest.infoMessage ? <Alert tone="success">{manifest.infoMessage}</Alert> : null}
      {manifest.canUpdateManifest ? (
        <Card>
          <form
            className={projectManifestStyles.form}
            onSubmit={(event) => {
              event.preventDefault();
              void manifest.submit();
            }}
          >
            <FormField id="packageJson" label={FIELD_STRINGS.packageJson} required>
              <Input
                id="packageJson"
                type="file"
                accept="application/json,.json"
                onChange={(event) =>
                  manifest.setPackageJsonFile(event.target.files?.[0] ?? null)
                }
              />
            </FormField>
            <FormField
              id="packageLock"
              label={FIELD_STRINGS.packageLock}
              hint={PROJECT_MANIFEST_STRINGS.packageLockHint}
            >
              <Input
                id="packageLock"
                type="file"
                accept="application/json,.json"
                onChange={(event) =>
                  manifest.setPackageLockFile(event.target.files?.[0] ?? null)
                }
              />
            </FormField>
            <Button type="submit" disabled={manifest.isSubmitting}>
              {manifest.isSubmitting ? (
                <>
                  <Spinner label={PROJECT_MANIFEST_STRINGS.updating} />
                  {PROJECT_MANIFEST_STRINGS.updatingProgress}
                </>
              ) : (
                PROJECT_MANIFEST_STRINGS.submit
              )}
            </Button>
          </form>
        </Card>
      ) : null}
    </div>
  );
}
