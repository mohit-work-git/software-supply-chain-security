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
import { useCreateProject } from "./createProject.ts";
import { CREATE_PROJECT_STRINGS } from "./createProjectConstants.ts";
import { createProjectStyles } from "./createProjectStyles.ts";

export function CreateProject() {
  const createProject = useCreateProject();

  return (
    <div className={createProjectStyles.page}>
      <PageHeader
        title={CREATE_PROJECT_STRINGS.title}
        description={CREATE_PROJECT_STRINGS.description}
      />
      <Card>
        {createProject.formError ? (
          <Alert className="mb-4" tone="danger">
            {createProject.formError}
          </Alert>
        ) : null}
        <form
          className={createProjectStyles.form}
          onSubmit={createProject.form.handleSubmit(createProject.submit)}
          noValidate
        >
          <FormField
            id="name"
            label={FIELD_STRINGS.projectName}
            error={createProject.form.formState.errors.name?.message}
            required
          >
            <Input
              id="name"
              aria-invalid={Boolean(createProject.form.formState.errors.name)}
              aria-describedby={describedBy(
                "name",
                createProject.form.formState.errors.name?.message,
              )}
              {...createProject.form.register("name")}
            />
          </FormField>
          <FormField
            id="permission"
            label={FIELD_STRINGS.contributorPermission}
            error={
              createProject.form.formState.errors.contributorPackagePermission?.message
            }
            required
          >
            <Select
              id="permission"
              {...createProject.form.register("contributorPackagePermission")}
            >
              {Object.values(ContributorPackagePermission).map((permission) => (
                <option key={permission} value={permission}>
                  {PERMISSION_STRINGS[permission]}
                </option>
              ))}
            </Select>
          </FormField>
          <Button type="submit" disabled={createProject.form.formState.isSubmitting}>
            {createProject.form.formState.isSubmitting ? (
              <>
                <Spinner label={CREATE_PROJECT_STRINGS.creating} />
                {CREATE_PROJECT_STRINGS.creatingProgress}
              </>
            ) : (
              CREATE_PROJECT_STRINGS.submit
            )}
          </Button>
        </form>
      </Card>
    </div>
  );
}
