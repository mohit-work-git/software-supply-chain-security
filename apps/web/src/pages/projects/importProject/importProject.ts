import { zodResolver } from "@hookform/resolvers/zod";
import { ContributorPackagePermission } from "@sscs/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { projectPath } from "@/app/config/routes";
import { APP_VALIDATION } from "@/app/config/strings";
import {
  createProjectSchema,
  type CreateProjectValues,
} from "@/features/projects/schemas/project-schemas";
import { importProject } from "@/features/projects/services/project-api";
import { JsonFileError, readJsonObjectFile } from "@/lib/read-json-object-file";
import { readUserFacingError } from "@/services/api/user-facing-error";

export function useImportProject() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const [packageJsonFile, setPackageJsonFile] = useState<File | null>(null);
  const [packageLockFile, setPackageLockFile] = useState<File | null>(null);
  const form = useForm<CreateProjectValues>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: {
      name: "",
      contributorPackagePermission: ContributorPackagePermission.APPROVAL_REQUIRED,
    },
    mode: "onTouched",
  });

  const importMutation = useMutation({
    mutationFn: importProject,
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: ["projects"] });
      navigate(projectPath(result.projectId), { replace: true });
    },
  });

  async function submit(values: CreateProjectValues) {
    setFormError(null);
    if (!packageJsonFile) {
      setFormError(APP_VALIDATION.FILE_REQUIRED);
      return;
    }

    try {
      const packageJson = await readJsonObjectFile(packageJsonFile);
      const packageLock = packageLockFile
        ? await readJsonObjectFile(packageLockFile)
        : undefined;
      await importMutation.mutateAsync({
        ...values,
        packageJson,
        packageLock,
      });
    } catch (error) {
      setFormError(
        error instanceof JsonFileError ? error.message : readUserFacingError(error),
      );
    }
  }

  return {
    form,
    formError,
    setPackageJsonFile,
    setPackageLockFile,
    submit,
  };
}
