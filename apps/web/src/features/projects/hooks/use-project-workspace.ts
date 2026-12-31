import { useQuery } from "@tanstack/react-query";
import { MemberRole } from "@sscs/shared";
import { useParams } from "react-router-dom";
import { useSession } from "@/features/authentication/hooks/session-context";
import { queryKeys } from "@/lib/query-keys";
import { getProject, listMembersForLookup } from "../services/project-api";

export function useProjectWorkspace() {
  const { projectId = "" } = useParams();
  const { user } = useSession();

  const projectQuery = useQuery({
    queryKey: queryKeys.project(projectId),
    queryFn: () => getProject(projectId),
    enabled: Boolean(projectId),
  });

  const membersQuery = useQuery({
    queryKey: queryKeys.membersLookup(projectId),
    queryFn: () => listMembersForLookup(projectId),
    enabled: Boolean(projectId),
  });

  const currentMember = membersQuery.data?.items.find(
    (member) => member.userId === user?.id,
  );
  const isOwner = currentMember?.role === MemberRole.OWNER;
  const isArchived = Boolean(projectQuery.data?.archived);
  const canMutate = isOwner && !isArchived;

  return {
    projectId,
    projectQuery,
    membersQuery,
    currentMember,
    isOwner,
    isArchived,
    canMutate,
  };
}
