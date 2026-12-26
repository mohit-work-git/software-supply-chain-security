import { Link } from "react-router-dom";
import { APP_ROUTES } from "@/app/config/routes";
import { ACTION_STRINGS, FIELD_STRINGS } from "@/app/config/strings";
import { describedBy } from "@/components/shared/described-by";
import { FormField } from "@/components/shared/form-field";
import { OtpField } from "@/components/shared/otp-field";
import { PasswordField } from "@/components/shared/password-field";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useResetPassword } from "./resetPassword.ts";
import { RESET_PASSWORD_STRINGS } from "./resetPasswordConstants.ts";
import { resetPasswordStyles } from "./resetPasswordStyles.ts";

export function ResetPassword() {
  const resetPassword = useResetPassword();

  return (
    <Card>
      <h1 className={resetPasswordStyles.title}>{RESET_PASSWORD_STRINGS.title}</h1>
      <p className={resetPasswordStyles.description}>
        {RESET_PASSWORD_STRINGS.description}
      </p>
      {resetPassword.formError ? (
        <Alert className={resetPasswordStyles.alert} tone="danger">
          {resetPassword.formError}
        </Alert>
      ) : null}
      <form
        className={resetPasswordStyles.form}
        onSubmit={resetPassword.form.handleSubmit(resetPassword.submit)}
        noValidate
      >
        <FormField
          id="email"
          label={FIELD_STRINGS.email}
          error={resetPassword.form.formState.errors.email?.message}
          required
        >
          <Input
            id="email"
            type="email"
            autoComplete="email"
            aria-invalid={Boolean(resetPassword.form.formState.errors.email)}
            aria-describedby={describedBy(
              "email",
              resetPassword.form.formState.errors.email?.message,
            )}
            {...resetPassword.form.register("email")}
          />
        </FormField>
        <OtpField
          error={resetPassword.form.formState.errors.otp?.message}
          disabled={resetPassword.form.formState.isSubmitting}
          registration={resetPassword.form.register("otp")}
        />
        <PasswordField
          id="password"
          label={FIELD_STRINGS.newPassword}
          autoComplete="new-password"
          error={resetPassword.form.formState.errors.password?.message}
          registration={resetPassword.form.register("password")}
        />
        <PasswordField
          id="confirmPassword"
          label={FIELD_STRINGS.confirmPassword}
          autoComplete="new-password"
          error={resetPassword.form.formState.errors.confirmPassword?.message}
          registration={resetPassword.form.register("confirmPassword")}
        />
        <Button type="submit" disabled={resetPassword.form.formState.isSubmitting}>
          {resetPassword.form.formState.isSubmitting ? (
            <>
              <Spinner label={RESET_PASSWORD_STRINGS.updatingPassword} />
              {RESET_PASSWORD_STRINGS.updating}
            </>
          ) : (
            RESET_PASSWORD_STRINGS.updatePassword
          )}
        </Button>
      </form>
      <p className={resetPasswordStyles.footer}>
        <Link className={resetPasswordStyles.link} to={APP_ROUTES.login}>
          {ACTION_STRINGS.backToSignIn}
        </Link>
      </p>
    </Card>
  );
}
