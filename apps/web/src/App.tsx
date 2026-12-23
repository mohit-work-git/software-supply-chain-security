import { useState } from "react";
import { SESSION_EXPIRED_MESSAGE, useSession } from "./auth/use-session";
import { AppTopBar, AuthTopBar, type AppView } from "./components/AppHeader";
import { AppLayout } from "./components/AppLayout";
import { Toast } from "./components/Toast";
import { AuthPage } from "./pages/AuthPage";
import { CreateProjectPage } from "./pages/CreateProjectPage";
import { InboxPage } from "./pages/InboxPage";
import { ProjectPage } from "./pages/ProjectPage";
import { ProjectsPage } from "./pages/ProjectsPage";
import { ToolsPage } from "./pages/ToolsPage";

function App() {
  const session = useSession();
  const [view, setView] = useState<AppView>(session.token ? "projects" : "auth");
  const [projectId, setProjectId] = useState<string | null>(null);
  const isAuthenticated = Boolean(session.token);

  function handleAuthenticated(token: string) {
    session.authenticate(token);
    setView("projects");
  }

  function handleChangeView(nextView: AppView) {
    setProjectId(null);
    setView(nextView);
  }

  function openProject(nextProjectId: string) {
    setProjectId(nextProjectId);
    setView("projects");
  }

  async function handleLogout() {
    await session.logout();
    setProjectId(null);
    setView("auth");
  }

  function handleAccountDeleted() {
    session.clearSession();
    setProjectId(null);
    setView("auth");
  }

  return (
    <>
      {session.hasExpiredSession ? (
        <Toast message={SESSION_EXPIRED_MESSAGE} />
      ) : null}
      <AppLayout
        isAuthenticated={isAuthenticated}
        chrome={
          isAuthenticated ? (
            <AppTopBar
              email={session.profile?.email ?? "Signed in"}
              activeView={view}
              onChangeView={handleChangeView}
              onLogout={() => {
                void handleLogout();
              }}
            />
          ) : (
            <AuthTopBar />
          )
        }
      >
        {!isAuthenticated || view === "auth" ? (
          <AuthPage onAuthenticated={handleAuthenticated} />
        ) : null}
        {session.token && view === "projects" && !projectId ? (
          <ProjectsPage
            token={session.token}
            onOpenProject={openProject}
            onCreateProject={() => setView("create")}
          />
        ) : null}
        {session.token && view === "create" ? (
          <CreateProjectPage
            token={session.token}
            onCancel={() => setView("projects")}
            onCreated={openProject}
          />
        ) : null}
        {session.token && view === "projects" && projectId ? (
          <ProjectPage
            token={session.token}
            currentUserId={session.profile?.id ?? ""}
            projectId={projectId}
            onBack={() => setProjectId(null)}
          />
        ) : null}
        {session.token && view === "inbox" ? (
          <InboxPage
            token={session.token}
            currentUserId={session.profile?.id ?? ""}
          />
        ) : null}
        {session.token && view === "tools" ? (
          <ToolsPage token={session.token} onAccountDeleted={handleAccountDeleted} />
        ) : null}
      </AppLayout>
    </>
  );
}

export default App;
