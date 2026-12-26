import { Outlet } from "react-router-dom";
import { ProductMark } from "@/components/shared/product-mark";
import { ThemeToggle } from "@/components/shared/theme-toggle";

export function AccountLayout() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-border bg-surface/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4">
          <ProductMark />
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
