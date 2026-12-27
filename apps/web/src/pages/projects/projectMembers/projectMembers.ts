import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { DEFAULT_PAGE } from "@/app/config/constants";
import { ACTION_STRINGS } from "@/app/config/strings";
import { useProjectWorkspace } from "@/features/projects/hooks/use-project-workspace";
import {
  inviteContributorSchema,
  type InviteContributorValues,
} from "@/features/projects/schemas/project-schemas";
import {
  getInviteKey,
  inviteContributor,
  listMembers,
  removeContributor,
  rotateInviteKey,
} from "@/features/projects/services/project-api";
import { queryKeys } from "@/lib/query-keys";
import { readUserFacingError } from "@/services/api/user-facing-error";
import { PROJECT_MEMBERS_STRINGS } from "./projectMembersConstants.ts";

export function useProjectMembers() {
  const queryClient = useQueryClient();
  const workspace = useProjectWorkspace();
  const [page, setPage] = useState(DEFAULT_PAGE);
  const [actionError, setActionError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const form = useForm<InviteContributorValues>({
    resolver: zodResolver(inviteContributorSchema),
    defaultValues: { email: "" },
    mode: "onTouched",
  });

  const membersQuery = useQuery({
    queryKey: queryKeys.members(workspace.projectId, page),
    queryFn: () => listMembers(workspace.projectId, page),
    enabled: Boolean(workspace.projectId),
  });

  const inviteKeyQuery = useQuery({
    queryKey: queryKeys.inviteKey(workspace.projectId),
    queryFn: () => getInviteKey(workspace.projectId),
    enabled:
      Boolean(workspace.projectId) &&
      workspace.isOwner &&
      Boolean(workspace.projectQuery.data) &&
      !workspace.isArchived,
  });

  async function refreshMembers() {
    await queryClient.invalidateQueries({
      queryKey: ["project", workspace.projectId, "members"],
    });
  }

  const inviteMutation = useMutation({
    mutationFn: (values: InviteContributorValues) =>
      inviteContributor(workspace.projectId, values),
    onSuccess: async () => {
      form.reset();
      setInfoMessage(PROJECT_MEMBERS_STRINGS.inviteSent);
      await refreshMembers();
    },
  });

  const rotateMutation = useMutation({
    mutationFn: () => rotateInviteKey(workspace.projectId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.inviteKey(workspace.projectId),
      });
    },
  });

  const removeMutation = useMutation({
    mutationFn: (userId: string) => removeContributor(workspace.projectId, userId),
    onSuccess: refreshMembers,
  });

  async function submitInvite(values: InviteContributorValues) {
    setActionError(null);
    setInfoMessage(null);
    try {
      await inviteMutation.mutateAsync(values);
    } catch (error) {
      setActionError(readUserFacingError(error));
    }
  }

  async function rotateKey() {
    setActionError(null);
    try {
      await rotateMutation.mutateAsync();
    } catch (error) {
      setActionError(readUserFacingError(error));
    }
  }

  async function removeMember(userId: string) {
    setActionError(null);
    try {
      await removeMutation.mutateAsync(userId);
    } catch (error) {
      setActionError(readUserFacingError(error));
    }
  }

  async function copyInviteKey() {
    const inviteKey = inviteKeyQuery.data?.inviteKey;
    if (!inviteKey) {
      return;
    }
    try {
      await navigator.clipboard.writeText(inviteKey);
      setCopied(true);
    } catch {
      setActionError(PROJECT_MEMBERS_STRINGS.copyFailed);
    }
  }

  return {
    ...workspace,
    page,
    setPage,
    form,
    membersQuery,
    inviteKeyQuery,
    actionError,
    infoMessage,
    copied,
    copyLabel: copied ? ACTION_STRINGS.copied : ACTION_STRINGS.copy,
    isInviting: inviteMutation.isPending,
    isRotating: rotateMutation.isPending,
    submitInvite,
    rotateKey,
    removeMember,
    copyInviteKey,
  };
}
