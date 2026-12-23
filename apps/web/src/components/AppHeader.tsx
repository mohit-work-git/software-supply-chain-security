import { Button } from "./Button";
import { BrandMark } from "./BrandMark";

export type AppView = "auth" | "projects" | "create" | "inbox" | "tools";

type AppTopBarProps = {
  email: string;
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  onLogout: () => void;
};

const AUTHENTICATED_VIEWS = [
  { id: "projects", label: "Projects" },
  { id: "inbox", label: "Inbox" },
  { id: "tools", label: "Chat" },
] as const;

export function AppTopBar({
  email,
  activeView,
  onChangeView,
  onLogout,
}: AppTopBarProps) {
  return (
    <aside className="sidebar">
      <BrandMark />
      <nav className="sidebar-nav" aria-label="Primary">
        {AUTHENTICATED_VIEWS.map((view) => {
          const isActive =
            view.id === "projects"
              ? activeView === "projects" || activeView === "create"
              : activeView === view.id;

          return (
            <Button
              key={view.id}
              variant="ghost"
              className={isActive ? "nav-item nav-item-active" : "nav-item"}
              aria-current={isActive ? "page" : undefined}
              onClick={() => onChangeView(view.id)}
            >
              {view.label}
            </Button>
          );
        })}
      </nav>
      <div className="sidebar-user">
        <span>{email}</span>
        <Button variant="secondary" onClick={onLogout}>
          Log out
        </Button>
      </div>
    </aside>
  );
}

export function AuthTopBar() {
  return (
    <header className="auth-topbar">
      <BrandMark />
    </header>
  );
}
