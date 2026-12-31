import { Link } from "react-router-dom";
import { APP_ROUTES } from "@/app/config/routes";
import { ACTION_STRINGS, FIELD_STRINGS, resendCodeIn } from "@/app/config/strings";
import { describedBy } from "@/components/shared/described-by";
import { FormField } from "@/components/shared/form-field";
import { OtpField } from "@/components/shared/otp-field";
import { PasswordField } from "@/components/shared/password-field";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useLogin } from "./login.ts";
import { LOGIN_STRINGS } from "./loginConstants.ts";
import { loginStyles } from "./loginStyles.ts";

export function Login() {
  const login = useLogin();

  return (
    <Card>
      <h1 className={loginStyles.title}>{LOGIN_STRINGS.title}</h1>
      <p className={loginStyles.description}>{LOGIN_STRINGS.description}</p>
      {login.didResetPassword ? (
        <Alert className={loginStyles.alert} tone="success">
          {LOGIN_STRINGS.passwordUpdated}
        </Alert>
      ) : null}
      {login.formError ? (
        <Alert className={loginStyles.alert} tone="danger">
          {login.formError}
        </Alert>
      ) : null}
      {login.infoMessage && login.credentials ? (
        <Alert className={loginStyles.alert} tone="info">
          {login.infoMessage}
        </Alert>
      ) : null}

      {!login.credentials ? (
        <form
          className={loginStyles.form}
          onSubmit={login.credentialsForm.handleSubmit(login.submitCredentials)}
          noValidate
        >
          <FormField
            id="email"
            label={FIELD_STRINGS.email}
            error={login.credentialsForm.formState.errors.email?.message}
            required
          >
            <Input
              id="email"
              type="email"
              autoComplete="email"
              aria-invalid={Boolean(login.credentialsForm.formState.errors.email)}
              aria-describedby={describedBy(
                "email",
                login.credentialsForm.formState.errors.email?.message,
              )}
              {...login.credentialsForm.register("email")}
            />
          </FormField>
          <PasswordField
            id="password"
            label={FIELD_STRINGS.password}
            autoComplete="current-password"
            error={login.credentialsForm.formState.errors.password?.message}
            registration={login.credentialsForm.register("password")}
          />
          <Button type="submit" disabled={login.credentialsForm.formState.isSubmitting}>
            {login.credentialsForm.formState.isSubmitting ? (
              <>
                <Spinner label={ACTION_STRINGS.sendingCode} />
                {ACTION_STRINGS.sendingCodeProgress}
              </>
            ) : (
              ACTION_STRINGS.continue
            )}
          </Button>
        </form>
      ) : (
        <form
          className={loginStyles.form}
          onSubmit={login.otpForm.handleSubmit(login.submitOtp)}
          noValidate
        >
          <OtpField
            error={login.otpForm.formState.errors.otp?.message}
            disabled={login.otpForm.formState.isSubmitting}
            registration={login.otpForm.register("otp")}
          />
          <Button type="submit" disabled={login.otpForm.formState.isSubmitting}>
            {login.otpForm.formState.isSubmitting ? (
              <>
                <Spinner label={ACTION_STRINGS.verifyingCode} />
                {ACTION_STRINGS.verifying}
              </>
            ) : (
              LOGIN_STRINGS.verifyAndSignIn
            )}
          </Button>
          <Button
            variant="outline"
            disabled={login.cooldown.isCoolingDown || login.isResending}
            onClick={() => void login.resendCode()}
          >
            {login.isResending ? (
              <>
                <Spinner label={ACTION_STRINGS.resendingCode} />
                {ACTION_STRINGS.resending}
              </>
            ) : login.cooldown.isCoolingDown ? (
              resendCodeIn(login.cooldown.secondsRemaining)
            ) : (
              ACTION_STRINGS.resendCode
            )}
          </Button>
          <Button variant="ghost" onClick={login.useDifferentAccount}>
            {LOGIN_STRINGS.useDifferentAccount}
          </Button>
        </form>
      )}

      <p className={loginStyles.footer}>
        <Link className={loginStyles.link} to={APP_ROUTES.forgotPassword}>
          {LOGIN_STRINGS.forgotPassword}
        </Link>
      </p>
      <p className={loginStyles.secondaryFooter}>
        {LOGIN_STRINGS.needAccount}{" "}
        <Link className={loginStyles.link} to={APP_ROUTES.register}>
          {LOGIN_STRINGS.createAccount}
        </Link>
      </p>
    </Card>
  );
}
