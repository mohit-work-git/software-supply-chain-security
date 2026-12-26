import { ContributorPackagePermission } from "@sscs/shared";
import { FIELD_STRINGS, PERMISSION_STRINGS } from "@/app/config/strings";
import { describedBy } from "@/components/shared/described-by";
import { FormField } from "@/components/shared/form-field";
import { PageHeader } from "@/components/shared/page-header";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { useImportProject } from "./importProject.ts";
import { IMPORT_PROJECT_STRINGS } from "./importProjectConstants.ts";
import { importProjectStyles } from "./importProjectStyles.ts";

export function ImportProject() {
  const importProject = useImportProject();

  return (
    <div className={importProjectStyles.page}>
      <PageHeader
        title={IMPORT_PROJECT_STRINGS.title}
        description={IMPORT_PROJECT_STRINGS.description}
      />
      <Card>
        {importProject.formError ? (
          <Alert className="mb-4" tone="danger">
            {importProject.formError}
          </Alert>
        ) : null}
        <form
          className={importProjectStyles.form}
          onSubmit={importProject.form.handleSubmit(importProject.submit)}
          noValidate
        >
          <FormField
            id="name"
            label={FIELD_STRINGS.projectName}
            error={importProject.form.formState.errors.name?.message}
            required
          >
            <Input id="name" {...importProject.form.register("name")} />
          </FormField>
          <FormField id="permission" label={FIELD_STRINGS.contributorPermission} required>
            <Select
              id="permission"
              {...importProject.form.register("contributorPackagePermission")}
            >
              {Object.values(ContributorPackagePermission).map((permission) => (
                <option key={permission} value={permission}>
                  {PERMISSION_STRINGS[permission]}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField id="packageJson" label={FIELD_STRINGS.packageJson} required>
            <Input
              id="packageJson"
              type="file"
              accept="application/json,.json"
              aria-describedby={describedBy("packageJson")}
              onChange={(event) =>
                importProject.setPackageJsonFile(event.target.files?.[0] ?? null)
              }
            />
          </FormField>
          <FormField
            id="packageLock"
            label={FIELD_STRINGS.packageLock}
            hint={IMPORT_PROJECT_STRINGS.packageLockHint}
          >
            <Input
              id="packageLock"
              type="file"
              accept="application/json,.json"
              onChange={(event) =>
                importProject.setPackageLockFile(event.target.files?.[0] ?? null)
              }
            />
          </FormField>
          <Button type="submit" disabled={importProject.form.formState.isSubmitting}>
            {importProject.form.formState.isSubmitting ? (
              <>
                <Spinner label={IMPORT_PROJECT_STRINGS.importing} />
                {IMPORT_PROJECT_STRINGS.importingProgress}
              </>
            ) : (
              IMPORT_PROJECT_STRINGS.submit
            )}
          </Button>
        </form>
      </Card>
    </div>
  );
}
