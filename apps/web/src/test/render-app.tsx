import { QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AppRouter } from "@/app/router/app-router";
import { ThemeProvider } from "@/app/providers/theme-provider";
import { SessionProvider } from "@/features/authentication/hooks/session-provider";
import { createQueryClient } from "@/lib/query-client";

export function renderApp(path = "/") {
  const queryClient = createQueryClient();

  return render(
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[path]}>
          <SessionProvider>
            <AppRouter />
          </SessionProvider>
        </MemoryRouter>
      </QueryClientProvider>
    </ThemeProvider>,
  );
}
