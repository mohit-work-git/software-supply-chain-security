import { useState, type FormEvent } from "react";
import { login, resendLoginOtp, verifyLoginOtp } from "../../api/auth-api";
import { Button } from "../../components/Button";
import { Field } from "../../components/Field";
import { StatusBanner } from "../../components/StatusBanner";
import { useStatus } from "../../hooks/use-status";

type LoginCardProps = {
  onAuthenticated: (token: string) => void;
};

export function LoginCard({ onAuthenticated }: LoginCardProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [awaitingOtp, setAwaitingOtp] = useState(false);
  const { error, message, isBusy, setMessage, run } = useStatus();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      if (awaitingOtp) {
        const result = await verifyLoginOtp(email, otp);
        onAuthenticated(result.token);
        return;
      }

      const result = await login(email, password);
      setAwaitingOtp(true);
      setOtp("");
      setMessage(result.message);
    });
  }

  function handleResend() {
    void run(async () => {
      const result = await resendLoginOtp(email, password);
      setMessage(result.message);
    });
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      {awaitingOtp ? (
        <>
          <h2>Enter email OTP</h2>
          <p className="muted">Check your inbox for the 6-digit code.</p>
        </>
      ) : null}
      <Field label="Email">
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          required
        />
      </Field>
      <Field label="Password">
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          required
        />
      </Field>
      {awaitingOtp ? (
        <Field label="Email OTP" hint="Check your inbox for the 6-digit code.">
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
          {awaitingOtp ? "Verify OTP" : "Send OTP"}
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
