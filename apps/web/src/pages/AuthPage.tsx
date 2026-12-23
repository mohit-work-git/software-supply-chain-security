import { useState } from "react";
import { Tabs } from "../components/Tabs";
import { LoginCard } from "../features/auth/LoginCard";
import { PasswordResetCard } from "../features/auth/PasswordResetCard";
import { RegisterCard } from "../features/auth/RegisterCard";

type AuthMode = "login" | "register" | "reset";

const AUTH_TABS = [
  { id: "login", label: "Sign in" },
  { id: "register", label: "Create account" },
  { id: "reset", label: "Reset" },
] as const;

const AUTH_COPY: Record<AuthMode, { title: string; description: string }> = {
  login: {
    title: "Sign in",
    description: "Use your work email to open projects, findings, and approvals.",
  },
  register: {
    title: "Create an account",
    description: "We email a code so we can confirm you own the address.",
  },
  reset: {
    title: "Reset password",
    description: "Enter your email to receive a reset code.",
  },
};

type AuthPageProps = {
  onAuthenticated: (token: string) => void;
};

export function AuthPage({ onAuthenticated }: AuthPageProps) {
  const [mode, setMode] = useState<AuthMode>("login");
  const copy = AUTH_COPY[mode];

  return (
    <section className="auth-shell">
      <div className="auth-hero">
        <p className="page-kicker">Supply chain workspace</p>
        <h1>See dependency risk before it ships.</h1>
        <p>
          Track projects, scan packages, review findings, and approve contributor
          changes from one place.
        </p>
        <ul>
          <li>Open findings stay at the top of every project.</li>
          <li>Owners approve dependency updates from the inbox.</li>
          <li>Email OTP confirms each sign-in and new account.</li>
        </ul>
      </div>
      <div className="auth-layout">
        <div className="auth-panel">
          <h1>{copy.title}</h1>
          <p className="muted">{copy.description}</p>
          <Tabs
            label="Account"
            tabs={AUTH_TABS}
            value={mode}
            onChange={setMode}
          />
          {mode === "login" ? <LoginCard onAuthenticated={onAuthenticated} /> : null}
          {mode === "register" ? (
            <RegisterCard onAuthenticated={onAuthenticated} />
          ) : null}
          {mode === "reset" ? <PasswordResetCard /> : null}
        </div>
      </div>
    </section>
  );
}
