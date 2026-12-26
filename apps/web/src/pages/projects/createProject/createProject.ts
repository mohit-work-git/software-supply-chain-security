import { zodResolver } from "@hookform/resolvers/zod";
import { ContributorPackagePermission } from "@sscs/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { projectPath } from "@/app/config/routes";
import {
  createProjectSchema,
  type CreateProjectValues,
} from "@/features/projects/schemas/project-schemas";
import { createProject } from "@/features/projects/services/project-api";
import { readUserFacingError } from "@/services/api/user-facing-error";

export function useCreateProject() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<CreateProjectValues>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: {
      name: "",
      contributorPackagePermission: ContributorPackagePermission.APPROVAL_REQUIRED,
    },
    mode: "onTouched",
  });

  const createMutation = useMutation({
    mutationFn: createProject,
    onSuccess: async (project) => {
      await queryClient.invalidateQueries({ queryKey: ["projects"] });
      navigate(projectPath(project.id), { replace: true });
    },
  });

  async function submit(values: CreateProjectValues) {
    setFormError(null);
    try {
      await createMutation.mutateAsync(values);
    } catch (error) {
      setFormError(readUserFacingError(error));
    }
  }

  return { form, formError, submit };
}
