import { useState, type FormEvent } from "react";
import { requestPasswordReset, resetPassword } from "../../api/auth-api";
import { Button } from "../../components/Button";
import { Field } from "../../components/Field";
import { StatusBanner } from "../../components/StatusBanner";
import { useStatus } from "../../hooks/use-status";

export function PasswordResetCard() {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const { error, message, isBusy, setMessage, run } = useStatus();

  function handleForgotPassword() {
    void run(async () => {
      const result = await requestPasswordReset(email);
      setMessage(result.message);
    });
  }

  function handleResetPassword(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      const result = await resetPassword(email, otp, password);
      setMessage(result.message);
    });
  }

  return (
    <form className="auth-form" onSubmit={handleResetPassword}>
      <p className="muted">We will email a reset code if that account exists.</p>
      <Field label="Email">
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          required
        />
      </Field>
      <Field label="Reset OTP">
        <input
          value={otp}
          onChange={(event) => setOtp(event.target.value)}
          inputMode="numeric"
          autoComplete="one-time-code"
          required
        />
      </Field>
      <Field label="New password" hint="Use at least 8 characters.">
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
          minLength={8}
          required
        />
      </Field>
      <div className="button-row">
        <Button
          variant="secondary"
          isBusy={isBusy}
          disabled={!email}
          onClick={handleForgotPassword}
        >
          Send reset code
        </Button>
        <Button type="submit" isBusy={isBusy} busyLabel="Working…">
          Update password
        </Button>
      </div>
      <StatusBanner message={error} tone="error" />
      <StatusBanner message={message} tone="success" />
    </form>
  );
}
