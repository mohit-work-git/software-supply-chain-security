import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { APP_ROUTES } from "@/app/config/routes";
import { NAV_STRINGS } from "@/app/config/strings";
import { ProductMark } from "@/components/shared/product-mark";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import { useSession } from "@/features/authentication/hooks/session-context";
import { cn } from "@/lib/cn";

const links = [
  { to: APP_ROUTES.projects, label: NAV_STRINGS.projects },
  { to: APP_ROUTES.inbox, label: NAV_STRINGS.inbox },
  { to: APP_ROUTES.account, label: NAV_STRINGS.account },
] as const;

export function AppLayout() {
  const { user } = useSession();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isMenuOpen) {
      return;
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") {
        return;
      }
      setIsMenuOpen(false);
      menuButtonRef.current?.focus();
    }

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isMenuOpen]);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="border-b border-border bg-surface lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between px-4 py-4">
          <ProductMark />
          <Button
            ref={menuButtonRef}
            className="lg:hidden"
            variant="ghost"
            size="icon"
            aria-label={isMenuOpen ? NAV_STRINGS.closeMenu : NAV_STRINGS.openMenu}
            aria-expanded={isMenuOpen}
            aria-controls="app-navigation"
            onClick={() => setIsMenuOpen((open) => !open)}
          >
            {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
        <nav
          id="app-navigation"
          className={cn(
            "flex-col gap-1 px-3 pb-4 lg:flex",
            isMenuOpen ? "flex" : "hidden",
          )}
        >
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                cn(
                  "rounded-md px-3 py-2 text-sm",
                  isActive
                    ? "bg-primary-soft text-primary"
                    : "text-foreground hover:bg-surface-muted",
                )
              }
              onClick={() => setIsMenuOpen(false)}
            >
              {link.label}
            </NavLink>
          ))}
          {user ? <p className="mt-4 px-3 text-xs text-muted">{user.email}</p> : null}
        </nav>
      </aside>
      <div className="flex min-h-screen flex-col">
        <header className="flex justify-end px-4 py-4">
          <ThemeToggle />
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
