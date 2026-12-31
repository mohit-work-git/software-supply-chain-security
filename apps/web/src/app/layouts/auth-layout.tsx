import { Outlet } from "react-router-dom";
import { AUTH_LAYOUT_STRINGS } from "@/app/config/strings";
import { ProductMark } from "@/components/shared/product-mark";
import { ThemeToggle } from "@/components/shared/theme-toggle";

export function AuthLayout() {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[minmax(18rem,28rem)_1fr]">
      <aside className="hidden bg-primary px-10 py-10 text-primary-foreground lg:flex lg:flex-col lg:justify-between">
        <ProductMark tone="inverse" />
        <div className="max-w-sm">
          <p className="text-2xl font-semibold tracking-tight">
            {AUTH_LAYOUT_STRINGS.headline}
          </p>
          <p className="mt-3 text-sm leading-6 text-primary-foreground/80">
            {AUTH_LAYOUT_STRINGS.summary}
          </p>
        </div>
        <p className="text-xs text-primary-foreground/70">
          {AUTH_LAYOUT_STRINGS.footnote}
        </p>
      </aside>
      <div className="flex min-h-screen flex-col">
        <header className="flex items-center justify-between px-4 py-4 lg:justify-end">
          <div className="lg:hidden">
            <ProductMark />
          </div>
          <ThemeToggle />
        </header>
        <main className="flex flex-1 items-start justify-center px-4 py-8 sm:items-center">
          <div className="w-full max-w-md">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
