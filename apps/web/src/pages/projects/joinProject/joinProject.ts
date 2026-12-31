import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { projectPath } from "@/app/config/routes";
import {
  joinProjectSchema,
  type JoinProjectValues,
} from "@/features/projects/schemas/project-schemas";
import { joinProject } from "@/features/projects/services/project-api";
import { readUserFacingError } from "@/services/api/user-facing-error";

export function useJoinProject() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<JoinProjectValues>({
    resolver: zodResolver(joinProjectSchema),
    defaultValues: { inviteKey: "" },
    mode: "onTouched",
  });

  const joinMutation = useMutation({
    mutationFn: joinProject,
    onSuccess: async (membership) => {
      await queryClient.invalidateQueries({ queryKey: ["projects"] });
      navigate(projectPath(membership.projectId), { replace: true });
    },
  });

  async function submit(values: JoinProjectValues) {
    setFormError(null);
    try {
      await joinMutation.mutateAsync(values);
    } catch (error) {
      setFormError(readUserFacingError(error));
    }
  }

  return { form, formError, submit };
}
