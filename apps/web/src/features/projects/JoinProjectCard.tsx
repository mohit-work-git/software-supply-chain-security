import { useState, type FormEvent } from "react";
import { joinProject } from "../../api/project-api";
import { Button } from "../../components/Button";
import { Field } from "../../components/Field";
import { StatusBanner } from "../../components/StatusBanner";
import { useStatus } from "../../hooks/use-status";

type JoinProjectCardProps = {
  token: string;
  onJoined: () => Promise<void>;
};

export function JoinProjectCard({ token, onJoined }: JoinProjectCardProps) {
  const [inviteKey, setInviteKey] = useState("");
  const { error, message, isBusy, setMessage, run } = useStatus();

  function handleJoin(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      await joinProject(token, inviteKey);
      setInviteKey("");
      setMessage("Joined project");
      await onJoined();
    });
  }

  return (
    <form className="auth-form" onSubmit={handleJoin}>
      <Field label="Invite key">
        <input
          value={inviteKey}
          onChange={(event) => setInviteKey(event.target.value)}
          placeholder="Paste the invite key"
          required
        />
      </Field>
      <div className="button-row">
        <Button type="submit" isBusy={isBusy} busyLabel="Joining…">
          Join project
        </Button>
      </div>
      <StatusBanner message={error} tone="error" />
      <StatusBanner message={message} tone="success" />
    </form>
  );
}
