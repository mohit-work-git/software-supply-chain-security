import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { AppLayout } from "@/app/layouts/app-layout";
import { AuthLayout } from "@/app/layouts/auth-layout";
import { ProjectLayout } from "@/app/layouts/project-layout";
import { PageLoading } from "@/components/shared/page-loading";
import { RedirectIfAuthenticated } from "@/features/authentication/components/redirect-if-authenticated";
import { RequireAuth } from "@/features/authentication/components/require-auth";
import { Home } from "@/pages/home/home.tsx";
import { NotFound } from "@/pages/notFound/notFound.tsx";
import { RouteDocumentTitle } from "./route-document-title";
import { SessionExpiryRedirect } from "./session-expiry-redirect";

const Login = lazy(() =>
  import("@/pages/auth/login/login.tsx").then((module) => ({ default: module.Login })),
);
const Register = lazy(() =>
  import("@/pages/auth/register/register.tsx").then((module) => ({
    default: module.Register,
  })),
);
const ForgotPassword = lazy(() =>
  import("@/pages/auth/forgotPassword/forgotPassword.tsx").then((module) => ({
    default: module.ForgotPassword,
  })),
);
const ResetPassword = lazy(() =>
  import("@/pages/auth/resetPassword/resetPassword.tsx").then((module) => ({
    default: module.ResetPassword,
  })),
);
const SessionExpired = lazy(() =>
  import("@/pages/auth/sessionExpired/sessionExpired.tsx").then((module) => ({
    default: module.SessionExpired,
  })),
);
const Account = lazy(() =>
  import("@/pages/account/account/account.tsx").then((module) => ({
    default: module.Account,
  })),
);
const ProjectList = lazy(() =>
  import("@/pages/projects/projectList/projectList.tsx").then((module) => ({
    default: module.ProjectList,
  })),
);
const CreateProject = lazy(() =>
  import("@/pages/projects/createProject/createProject.tsx").then((module) => ({
    default: module.CreateProject,
  })),
);
const ImportProject = lazy(() =>
  import("@/pages/projects/importProject/importProject.tsx").then((module) => ({
    default: module.ImportProject,
  })),
);
const JoinProject = lazy(() =>
  import("@/pages/projects/joinProject/joinProject.tsx").then((module) => ({
    default: module.JoinProject,
  })),
);
const ProjectOverview = lazy(() =>
  import("@/pages/projects/projectOverview/projectOverview.tsx").then((module) => ({
    default: module.ProjectOverview,
  })),
);
const ProjectDependencies = lazy(() =>
  import("@/pages/projects/projectDependencies/projectDependencies.tsx").then(
    (module) => ({
      default: module.ProjectDependencies,
    }),
  ),
);
const ProjectFindings = lazy(() =>
  import("@/pages/projects/projectFindings/projectFindings.tsx").then((module) => ({
    default: module.ProjectFindings,
  })),
);
const ProjectScans = lazy(() =>
  import("@/pages/projects/projectScans/projectScans.tsx").then((module) => ({
    default: module.ProjectScans,
  })),
);
const ProjectMembers = lazy(() =>
  import("@/pages/projects/projectMembers/projectMembers.tsx").then((module) => ({
    default: module.ProjectMembers,
  })),
);
const ProjectAudit = lazy(() =>
  import("@/pages/projects/projectAudit/projectAudit.tsx").then((module) => ({
    default: module.ProjectAudit,
  })),
);
const ProjectManifest = lazy(() =>
  import("@/pages/projects/projectManifest/projectManifest.tsx").then((module) => ({
    default: module.ProjectManifest,
  })),
);
const ProjectSettings = lazy(() =>
  import("@/pages/projects/projectSettings/projectSettings.tsx").then((module) => ({
    default: module.ProjectSettings,
  })),
);
const Inbox = lazy(() =>
  import("@/pages/inbox/inbox/inbox.tsx").then((module) => ({ default: module.Inbox })),
);

export function AppRouter() {
  return (
    <>
      <SessionExpiryRedirect />
      <RouteDocumentTitle />
      <Suspense fallback={<PageLoading />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route element={<RedirectIfAuthenticated />}>
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/session-expired" element={<SessionExpired />} />
            </Route>
          </Route>
          <Route element={<RequireAuth />}>
            <Route element={<AppLayout />}>
              <Route path="/projects" element={<ProjectList />} />
              <Route path="/projects/new" element={<CreateProject />} />
              <Route path="/projects/import" element={<ImportProject />} />
              <Route path="/projects/join" element={<JoinProject />} />
              <Route path="/projects/:projectId" element={<ProjectLayout />}>
                <Route index element={<ProjectOverview />} />
                <Route path="dependencies" element={<ProjectDependencies />} />
                <Route path="findings" element={<ProjectFindings />} />
                <Route path="scans" element={<ProjectScans />} />
                <Route path="members" element={<ProjectMembers />} />
                <Route path="audit" element={<ProjectAudit />} />
                <Route path="manifest" element={<ProjectManifest />} />
                <Route path="settings" element={<ProjectSettings />} />
              </Route>
              <Route path="/inbox" element={<Inbox />} />
              <Route path="/account" element={<Account />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </>
  );
}
