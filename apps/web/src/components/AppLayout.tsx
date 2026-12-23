import type { ReactNode } from "react";

type AppLayoutProps = {
  isAuthenticated: boolean;
  chrome: ReactNode;
  children: ReactNode;
};

export function AppLayout({ isAuthenticated, chrome, children }: AppLayoutProps) {
  return (
    <div className={isAuthenticated ? "app-shell app-shell-app" : "app-shell app-shell-auth"}>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      {chrome}
      <main id="main-content" className="app-main">
        <div className="app-content">{children}</div>
      </main>
    </div>
  );
}
