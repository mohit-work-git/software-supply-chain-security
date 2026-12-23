import { useState, type FormEvent } from "react";
import {
  registerAccount,
  resendRegisterOtp,
  verifyRegisterOtp,
} from "../../api/auth-api";
import { Button } from "../../components/Button";
import { Field } from "../../components/Field";
import { StatusBanner } from "../../components/StatusBanner";
import { useStatus } from "../../hooks/use-status";

type RegisterCardProps = {
  onAuthenticated: (token: string) => void;
};

export function RegisterCard({ onAuthenticated }: RegisterCardProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [awaitingOtp, setAwaitingOtp] = useState(false);
  const { error, message, isBusy, setMessage, run } = useStatus();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      if (awaitingOtp) {
        const result = await verifyRegisterOtp(email, otp);
        onAuthenticated(result.token);
        return;
      }

      const result = await registerAccount(name, email, password);
      setAwaitingOtp(true);
      setOtp("");
      setMessage(result.message);
    });
  }

  function handleResend() {
    void run(async () => {
      const result = await resendRegisterOtp(email, password);
      setMessage(result.message);
    });
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      {awaitingOtp ? (
        <>
          <h2>Confirm your email</h2>
          <p className="muted">
            Enter the 6-digit code. The account is created only after you verify it.
          </p>
        </>
      ) : null}
      <Field label="Name">
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          autoComplete="name"
          required
        />
      </Field>
      <Field label="Email">
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          required
        />
      </Field>
      <Field label="Password" hint="Use at least 8 characters.">
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
          minLength={8}
          required
        />
      </Field>
      {awaitingOtp ? (
        <Field label="Registration OTP">
          <input
            value={otp}
            onChange={(event) => setOtp(event.target.value)}
            inputMode="numeric"
            autoComplete="one-time-code"
            required
          />
        </Field>
      ) : null}
      <div className="button-row">
        <Button type="submit" isBusy={isBusy} busyLabel="Working…">
          {awaitingOtp ? "Verify email" : "Send registration OTP"}
        </Button>
        {awaitingOtp ? (
          <Button variant="secondary" isBusy={isBusy} onClick={handleResend}>
            Resend OTP
          </Button>
        ) : null}
      </div>
      <StatusBanner message={error} tone="error" />
      <StatusBanner message={message} tone="success" />
    </form>
  );
}
