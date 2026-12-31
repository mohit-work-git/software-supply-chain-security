import { ContributorPackagePermission } from "@sscs/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { APP_VALIDATION } from "@/app/config/strings";
import { useProjectWorkspace } from "@/features/projects/hooks/use-project-workspace";
import { updateManifest } from "@/features/projects/services/project-api";
import { JsonFileError, readJsonObjectFile } from "@/lib/read-json-object-file";
import { readUserFacingError } from "@/services/api/user-facing-error";
import { PROJECT_MANIFEST_STRINGS } from "./projectManifestConstants.ts";

export function useProjectManifest() {
  const queryClient = useQueryClient();
  const workspace = useProjectWorkspace();
  const [packageJsonFile, setPackageJsonFile] = useState<File | null>(null);
  const [packageLockFile, setPackageLockFile] = useState<File | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const permission = workspace.projectQuery.data?.contributorPackagePermission;
  const canUpdateManifest =
    !workspace.isArchived &&
    (workspace.isOwner ||
      permission === ContributorPackagePermission.CAN_MODIFY ||
      permission === ContributorPackagePermission.APPROVAL_REQUIRED);

  const updateMutation = useMutation({
    mutationFn: (body: {
      packageJson: Record<string, unknown>;
      packageLock?: Record<string, unknown>;
    }) => updateManifest(workspace.projectId, body),
    onSuccess: async (result) => {
      setInfoMessage(
        result.status === "PENDING"
          ? PROJECT_MANIFEST_STRINGS.pending
          : PROJECT_MANIFEST_STRINGS.applied,
      );
      await queryClient.invalidateQueries({
        queryKey: ["project", workspace.projectId],
      });
    },
  });

  async function submit() {
    setFormError(null);
    setInfoMessage(null);
    if (!packageJsonFile) {
      setFormError(APP_VALIDATION.FILE_REQUIRED);
      return;
    }

    setIsSubmitting(true);
    try {
      const packageJson = await readJsonObjectFile(packageJsonFile);
      const packageLock = packageLockFile
        ? await readJsonObjectFile(packageLockFile)
        : undefined;
      await updateMutation.mutateAsync({ packageJson, packageLock });
    } catch (error) {
      setFormError(
        error instanceof JsonFileError ? error.message : readUserFacingError(error),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return {
    ...workspace,
    canUpdateManifest,
    formError,
    infoMessage,
    isSubmitting,
    setPackageJsonFile,
    setPackageLockFile,
    submit,
  };
}
