import { useState, type FormEvent } from "react";
import { updateManifest } from "../../api/project-api";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Field } from "../../components/Field";
import { StatusBanner } from "../../components/StatusBanner";
import { useStatus } from "../../hooks/use-status";
import { parseJsonObject } from "../../lib/parse-json-object";
import { readJsonFileText } from "../../lib/read-json-file";

type ManifestCardProps = {
  token: string;
  projectId: string;
  onChanged: () => Promise<void>;
};

export function ManifestCard({ token, projectId, onChanged }: ManifestCardProps) {
  const [manifest, setManifest] = useState("");
  const [packageLock, setPackageLock] = useState("");
  const { error, message, isBusy, setMessage, setError, run } = useStatus();

  async function loadJsonFile(
    file: File | undefined,
    applyText: (text: string) => void,
  ) {
    if (!file) {
      return;
    }

    try {
      applyText(await readJsonFileText(file));
      setError("");
    } catch {
      setError("Uploaded file must be a JSON object");
    }
  }

  function handleManifest(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      const result = await updateManifest(
        token,
        projectId,
        parseJsonObject(manifest),
        packageLock ? parseJsonObject(packageLock) : undefined,
      );
      setMessage(`Dependency update: ${result.status}`);
      await onChanged();
    });
  }

  return (
    <Card
      title="Update dependencies"
      description="Upload a new package.json to replace the current dependency list. Contributors may need owner approval."
    >
      <form className="auth-form" onSubmit={handleManifest}>
        <Field label="package.json file">
          <input
            type="file"
            accept=".json,application/json"
            onChange={(event) => {
              void loadJsonFile(event.target.files?.[0], setManifest);
            }}
          />
        </Field>
        <Field label="package.json">
          <textarea
            className="mono"
            rows={8}
            value={manifest}
            onChange={(event) => setManifest(event.target.value)}
            required
          />
        </Field>
        <Field label="package-lock.json file" hint="Optional.">
          <input
            type="file"
            accept=".json,application/json"
            onChange={(event) => {
              void loadJsonFile(event.target.files?.[0], setPackageLock);
            }}
          />
        </Field>
        {packageLock ? (
          <Field label="package-lock.json">
            <textarea
              className="mono"
              rows={6}
              value={packageLock}
              onChange={(event) => setPackageLock(event.target.value)}
            />
          </Field>
        ) : null}
        <Button type="submit" isBusy={isBusy} busyLabel="Updating…">
          Update dependencies
        </Button>
        <StatusBanner message={error} tone="error" />
        <StatusBanner message={message} tone="success" />
      </form>
    </Card>
  );
}
