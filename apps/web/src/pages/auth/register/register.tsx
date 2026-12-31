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
import { Toast } from "@/components/ui/toast";
import { useRegister } from "./register.ts";
import { REGISTER_STRINGS } from "./registerConstants.ts";
import { registerStyles } from "./registerStyles.ts";

export function Register() {
  const register = useRegister();

  return (
    <>
      {register.toastMessage ? (
        <Toast message={register.toastMessage} onDismiss={register.dismissToast} />
      ) : null}
      <Card>
        <h1 className={registerStyles.title}>{REGISTER_STRINGS.title}</h1>
        <p className={registerStyles.description}>{REGISTER_STRINGS.description}</p>
        {register.formError ? (
          <Alert className={registerStyles.alert} tone="danger">
            {register.formError}
          </Alert>
        ) : null}
        {register.infoMessage && register.pending ? (
          <Alert className={registerStyles.alert} tone="info">
            {register.infoMessage}
          </Alert>
        ) : null}

        {!register.pending ? (
          <form
            className={registerStyles.form}
            onSubmit={register.registerForm.handleSubmit(register.submitRegistration)}
            noValidate
          >
            <FormField
              id="name"
              label={FIELD_STRINGS.name}
              error={register.registerForm.formState.errors.name?.message}
              required
            >
              <Input
                id="name"
                autoComplete="name"
                aria-invalid={Boolean(register.registerForm.formState.errors.name)}
                aria-describedby={describedBy(
                  "name",
                  register.registerForm.formState.errors.name?.message,
                )}
                {...register.registerForm.register("name")}
              />
            </FormField>
            <FormField
              id="email"
              label={FIELD_STRINGS.email}
              error={register.registerForm.formState.errors.email?.message}
              required
            >
              <Input
                id="email"
                type="email"
                autoComplete="email"
                aria-invalid={Boolean(register.registerForm.formState.errors.email)}
                aria-describedby={describedBy(
                  "email",
                  register.registerForm.formState.errors.email?.message,
                )}
                {...register.registerForm.register("email")}
              />
            </FormField>
            <PasswordField
              id="password"
              label={FIELD_STRINGS.password}
              autoComplete="new-password"
              error={register.registerForm.formState.errors.password?.message}
              registration={register.registerForm.register("password")}
            />
            <Button type="submit" disabled={register.registerForm.formState.isSubmitting}>
              {register.registerForm.formState.isSubmitting ? (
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
            className={registerStyles.form}
            onSubmit={register.otpForm.handleSubmit(register.submitOtp)}
            noValidate
          >
            <OtpField
              error={register.otpForm.formState.errors.otp?.message}
              disabled={register.otpForm.formState.isSubmitting}
              registration={register.otpForm.register("otp")}
            />
            <Button type="submit" disabled={register.otpForm.formState.isSubmitting}>
              {register.otpForm.formState.isSubmitting ? (
                <>
                  <Spinner label={REGISTER_STRINGS.creatingAccount} />
                  {REGISTER_STRINGS.creatingAccountProgress}
                </>
              ) : (
                REGISTER_STRINGS.verifyAndContinue
              )}
            </Button>
            <Button
              variant="outline"
              disabled={register.cooldown.isCoolingDown || register.isResending}
              onClick={() => void register.resendCode()}
            >
              {register.isResending ? (
                <>
                  <Spinner label={ACTION_STRINGS.resendingCode} />
                  {ACTION_STRINGS.resending}
                </>
              ) : register.cooldown.isCoolingDown ? (
                resendCodeIn(register.cooldown.secondsRemaining)
              ) : (
                ACTION_STRINGS.resendCode
              )}
            </Button>
          </form>
        )}

        <p className={registerStyles.footer}>
          {REGISTER_STRINGS.alreadyHaveAccount}{" "}
          <Link className={registerStyles.link} to={APP_ROUTES.login}>
            {REGISTER_STRINGS.signIn}
          </Link>
        </p>
      </Card>
    </>
  );
}
