import { useSession } from "@/features/authentication/hooks/session-context";

export function useHome() {
  const { status } = useSession();
  return { status };
}
