import { useEffect, useState } from "react";
import type { UserProfileDto } from "@sscs/shared";
import { deleteAccount, getProfile } from "../../api/auth-api";
import { readErrorMessage } from "../../api/client";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { LoadingState } from "../../components/LoadingState";
import { StatusBanner } from "../../components/StatusBanner";
import { useConfirmDialog } from "../../hooks/use-confirm-dialog";
import { useStatus } from "../../hooks/use-status";
import { formatTimestamp } from "../../lib/labels";

type ProfileCardProps = {
  token: string;
  onAccountDeleted: () => void;
};

export function ProfileCard({ token, onAccountDeleted }: ProfileCardProps) {
  const [profile, setProfile] = useState<UserProfileDto | null>(null);
  const [loadError, setLoadError] = useState("");
  const { error, isBusy, run } = useStatus();
  const confirm = useConfirmDialog();

  useEffect(() => {
    let cancelled = false;

    void getProfile(token)
      .then((result) => {
        if (!cancelled) {
          setProfile(result);
          setLoadError("");
        }
      })
      .catch((caught) => {
        if (!cancelled) {
          setLoadError(readErrorMessage(caught));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  async function handleDeleteAccount() {
    const confirmed = await confirm.ask(
      "Delete account",
      "This cannot be undone.",
      "Delete account",
    );
    if (!confirmed) {
      return;
    }

    void run(async () => {
      await deleteAccount(token);
      onAccountDeleted();
    });
  }

  return (
    <Card title="Account">
      {profile ? (
        <div className="profile-grid">
          <strong>{profile.name}</strong>
          <span>{profile.email}</span>
          <span>Joined {formatTimestamp(profile.createdAt)}</span>
        </div>
      ) : (
        <LoadingState message="Loading account…" />
      )}
      <Button variant="danger" isBusy={isBusy} onClick={() => void handleDeleteAccount()}>
        Delete account
      </Button>
      <StatusBanner message={loadError || error} tone="error" />
      {confirm.pending ? (
        <ConfirmDialog
          title={confirm.pending.title}
          description={confirm.pending.description}
          confirmLabel={confirm.pending.confirmLabel}
          onConfirm={confirm.confirm}
          onCancel={confirm.cancel}
        />
      ) : null}
    </Card>
  );
}
