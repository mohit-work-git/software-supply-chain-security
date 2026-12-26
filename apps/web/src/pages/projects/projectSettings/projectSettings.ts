import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { APP_ROUTES } from "@/app/config/routes";
import { useProjectWorkspace } from "@/features/projects/hooks/use-project-workspace";
import {
  projectNameSchema,
  type ProjectNameValues,
} from "@/features/projects/schemas/project-schemas";
import {
  archiveProject,
  deleteProject,
  renameProject,
} from "@/features/projects/services/project-api";
import { queryKeys } from "@/lib/query-keys";
import { readUserFacingError } from "@/services/api/user-facing-error";

export function useProjectSettings() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const workspace = useProjectWorkspace();
  const [formError, setFormError] = useState<string | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const form = useForm<ProjectNameValues>({
    resolver: zodResolver(projectNameSchema),
    defaultValues: { name: "" },
    mode: "onTouched",
  });

  useEffect(() => {
    if (workspace.projectQuery.data) {
      form.reset({ name: workspace.projectQuery.data.name });
    }
  }, [form, workspace.projectQuery.data]);

  async function refreshProject() {
    await queryClient.invalidateQueries({
      queryKey: queryKeys.project(workspace.projectId),
    });
    await queryClient.invalidateQueries({ queryKey: ["projects"] });
  }

  const renameMutation = useMutation({
    mutationFn: (values: ProjectNameValues) => renameProject(workspace.projectId, values),
    onSuccess: refreshProject,
  });
  const archiveMutation = useMutation({
    mutationFn: () => archiveProject(workspace.projectId),
    onSuccess: refreshProject,
  });
  const deleteMutation = useMutation({
    mutationFn: () => deleteProject(workspace.projectId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["projects"] });
      navigate(APP_ROUTES.projects, { replace: true });
    },
  });

  async function submitRename(values: ProjectNameValues) {
    setFormError(null);
    try {
      await renameMutation.mutateAsync(values);
    } catch (error) {
      setFormError(readUserFacingError(error));
    }
  }

  async function archive() {
    setFormError(null);
    try {
      await archiveMutation.mutateAsync();
    } catch (error) {
      setFormError(readUserFacingError(error));
    }
  }

  async function confirmDelete() {
    setFormError(null);
    try {
      await deleteMutation.mutateAsync();
    } catch (error) {
      setFormError(readUserFacingError(error));
    }
  }

  return {
    ...workspace,
    form,
    formError,
    isDeleteOpen,
    setIsDeleteOpen,
    isRenaming: renameMutation.isPending,
    isArchiving: archiveMutation.isPending,
    isDeleting: deleteMutation.isPending,
    submitRename,
    archive,
    confirmDelete,
  };
}
