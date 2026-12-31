export const APP_ROUTES = {
  home: "/",
  login: "/login",
  register: "/register",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  account: "/account",
  sessionExpired: "/session-expired",
  projects: "/projects",
  createProject: "/projects/new",
  importProject: "/projects/import",
  joinProject: "/projects/join",
  inbox: "/inbox",
} as const;

export const AUTHENTICATED_HOME = APP_ROUTES.projects;

export function projectPath(projectId: string): string {
  return `${APP_ROUTES.projects}/${projectId}`;
}

export function projectSectionPath(projectId: string, section: string): string {
  return `${projectPath(projectId)}/${section}`;
}
