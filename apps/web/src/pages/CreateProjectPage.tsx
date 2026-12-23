import { useState, type FormEvent } from "react";
import {
  ContributorPackagePermission,
  type ContributorPackagePermission as Permission,
} from "@sscs/shared";
import { importProject } from "../api/project-api";
import { Button } from "../components/Button";
import { Field } from "../components/Field";
import { PageHeader } from "../components/PageHeader";
import { StatusBanner } from "../components/StatusBanner";
import { useStatus } from "../hooks/use-status";
import { permissionLabel } from "../lib/labels";
import { parseJsonObject } from "../lib/parse-json-object";
import { readJsonFileText } from "../lib/read-json-file";

const PERMISSIONS = Object.values(ContributorPackagePermission);

type CreateProjectPageProps = {
  token: string;
  onCancel: () => void;
  onCreated: (projectId: string) => void;
};

export function CreateProjectPage({
  token,
  onCancel,
  onCreated,
}: CreateProjectPageProps) {
  const [name, setName] = useState("");
  const [permission, setPermission] = useState<Permission>("APPROVAL_REQUIRED");
  const [packageJson, setPackageJson] = useState("");
  const [packageLock, setPackageLock] = useState("");
  const { error, isBusy, setError, run } = useStatus();

  async function handlePackageJsonFile(file: File | undefined) {
    if (!file) {
      return;
    }

    try {
      setPackageJson(await readJsonFileText(file));
      setError("");
    } catch {
      setError("package.json must be a JSON object");
    }
  }

  async function handlePackageLockFile(file: File | undefined) {
    if (!file) {
      return;
    }

    try {
      setPackageLock(await readJsonFileText(file));
      setError("");
    } catch {
      setError("package-lock.json must be a JSON object");
    }
  }

  function handleCreate(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      const result = await importProject(token, {
        name,
        packageJson: parseJsonObject(packageJson),
        packageLock: packageLock ? parseJsonObject(packageLock) : undefined,
        contributorPackagePermission: permission,
      });
      onCreated(result.projectId);
    });
  }

  return (
    <section className="stack">
      <PageHeader
        kicker="Create"
        title="New project"
        description="Name the project and add package.json first. Lockfile and contributor access come next."
        actions={
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        }
      />
      <form className="create-grid" onSubmit={handleCreate}>
        <div className="card stack">
          <h2>Project and dependencies</h2>
          <Field label="Project name">
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="payments-service"
              required
            />
          </Field>
          <Field
            label="package.json"
            hint="Required. This creates the project and its dependency list together."
          >
            <input
              type="file"
              accept=".json,application/json"
              onChange={(event) => {
                void handlePackageJsonFile(event.target.files?.[0]);
              }}
            />
          </Field>
          <Field label="package.json contents">
            <textarea
              className="mono"
              rows={12}
              value={packageJson}
              onChange={(event) => setPackageJson(event.target.value)}
              placeholder='{"dependencies":{"lodash":"4.17.21"}}'
              required
            />
          </Field>
        </div>
        <div className="card stack">
          <h2>Access and lockfile</h2>
          <Field
            label="package-lock.json"
            hint="Optional. Lockfile versions are used when this file is present."
          >
            <input
              type="file"
              accept=".json,application/json"
              onChange={(event) => {
                void handlePackageLockFile(event.target.files?.[0]);
              }}
            />
          </Field>
          {packageLock ? (
            <Field label="package-lock.json contents">
              <textarea
                className="mono"
                rows={8}
                value={packageLock}
                onChange={(event) => setPackageLock(event.target.value)}
              />
            </Field>
          ) : null}
          <Field label="Contributor permission">
            <select
              value={permission}
              onChange={(event) => setPermission(event.target.value as Permission)}
            >
              {PERMISSIONS.map((value) => (
                <option key={value} value={value}>
                  {permissionLabel(value)}
                </option>
              ))}
            </select>
          </Field>
          <Button type="submit" isBusy={isBusy} busyLabel="Creating…">
            Create project and scan
          </Button>
          <StatusBanner message={error} tone="error" />
        </div>
      </form>
    </section>
  );
}
