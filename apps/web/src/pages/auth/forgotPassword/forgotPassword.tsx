import { Link } from "react-router-dom";
import { APP_ROUTES } from "@/app/config/routes";
import { ACTION_STRINGS, FIELD_STRINGS } from "@/app/config/strings";
import { describedBy } from "@/components/shared/described-by";
import { FormField } from "@/components/shared/form-field";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useForgotPassword } from "./forgotPassword.ts";
import { FORGOT_PASSWORD_STRINGS } from "./forgotPasswordConstants.ts";
import { forgotPasswordStyles } from "./forgotPasswordStyles.ts";

export function ForgotPassword() {
  const forgotPassword = useForgotPassword();

  return (
    <Card>
      <h1 className={forgotPasswordStyles.title}>{FORGOT_PASSWORD_STRINGS.title}</h1>
      <p className={forgotPasswordStyles.description}>
        {FORGOT_PASSWORD_STRINGS.description}
      </p>
      {forgotPassword.formError ? (
        <Alert className={forgotPasswordStyles.alert} tone="danger">
          {forgotPassword.formError}
        </Alert>
      ) : null}
      {forgotPassword.successMessage ? (
        <Alert className={forgotPasswordStyles.alert} tone="success">
          {forgotPassword.successMessage}
        </Alert>
      ) : null}
      <form
        className={forgotPasswordStyles.form}
        onSubmit={forgotPassword.form.handleSubmit(forgotPassword.submit)}
        noValidate
      >
        <FormField
          id="email"
          label={FIELD_STRINGS.email}
          error={forgotPassword.form.formState.errors.email?.message}
          required
        >
          <Input
            id="email"
            type="email"
            autoComplete="email"
            aria-invalid={Boolean(forgotPassword.form.formState.errors.email)}
            aria-describedby={describedBy(
              "email",
              forgotPassword.form.formState.errors.email?.message,
            )}
            {...forgotPassword.form.register("email")}
          />
        </FormField>
        <Button type="submit" disabled={forgotPassword.form.formState.isSubmitting}>
          {forgotPassword.form.formState.isSubmitting ? (
            <>
              <Spinner label={FORGOT_PASSWORD_STRINGS.sendingResetCode} />
              {FORGOT_PASSWORD_STRINGS.sending}
            </>
          ) : (
            FORGOT_PASSWORD_STRINGS.sendResetCode
          )}
        </Button>
      </form>
      {forgotPassword.successMessage ? (
        <p className={forgotPasswordStyles.nextStep}>
          <Link className={forgotPasswordStyles.link} to={APP_ROUTES.resetPassword}>
            {FORGOT_PASSWORD_STRINGS.enterResetCode}
          </Link>
        </p>
      ) : null}
      <p className={forgotPasswordStyles.footer}>
        <Link className={forgotPasswordStyles.link} to={APP_ROUTES.login}>
          {ACTION_STRINGS.backToSignIn}
        </Link>
      </p>
    </Card>
  );
}
