import { FIELD_STRINGS } from "@/app/config/strings";
import { FormField } from "@/components/shared/form-field";
import { PageHeader } from "@/components/shared/page-header";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useJoinProject } from "./joinProject.ts";
import { JOIN_PROJECT_STRINGS } from "./joinProjectConstants.ts";
import { joinProjectStyles } from "./joinProjectStyles.ts";

export function JoinProject() {
  const joinProject = useJoinProject();

  return (
    <div className={joinProjectStyles.page}>
      <PageHeader
        title={JOIN_PROJECT_STRINGS.title}
        description={JOIN_PROJECT_STRINGS.description}
      />
      <Card>
        {joinProject.formError ? (
          <Alert className="mb-4" tone="danger">
            {joinProject.formError}
          </Alert>
        ) : null}
        <form
          className={joinProjectStyles.form}
          onSubmit={joinProject.form.handleSubmit(joinProject.submit)}
          noValidate
        >
          <FormField
            id="inviteKey"
            label={FIELD_STRINGS.inviteKey}
            error={joinProject.form.formState.errors.inviteKey?.message}
            required
          >
            <Input
              id="inviteKey"
              autoComplete="off"
              {...joinProject.form.register("inviteKey")}
            />
          </FormField>
          <Button type="submit" disabled={joinProject.form.formState.isSubmitting}>
            {joinProject.form.formState.isSubmitting ? (
              <>
                <Spinner label={JOIN_PROJECT_STRINGS.joining} />
                {JOIN_PROJECT_STRINGS.joiningProgress}
              </>
            ) : (
              JOIN_PROJECT_STRINGS.submit
            )}
          </Button>
        </form>
      </Card>
    </div>
  );
}
