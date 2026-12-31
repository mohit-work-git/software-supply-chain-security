export const queryKeys = {
  projects: (page: number) => ["projects", page] as const,
  project: (projectId: string) => ["project", projectId] as const,
  members: (projectId: string, page: number) =>
    ["project", projectId, "members", page] as const,
  membersLookup: (projectId: string) =>
    ["project", projectId, "members", "lookup"] as const,
  dependencies: (projectId: string, page: number) =>
    ["project", projectId, "dependencies", page] as const,
  findings: (projectId: string, query: string) =>
    ["project", projectId, "findings", query] as const,
  scans: (projectId: string, page: number) =>
    ["project", projectId, "scans", page] as const,
  auditLogs: (projectId: string, page: number) =>
    ["project", projectId, "audit", page] as const,
  inviteKey: (projectId: string) => ["project", projectId, "invite-key"] as const,
  notifications: (page: number) => ["notifications", page] as const,
};
