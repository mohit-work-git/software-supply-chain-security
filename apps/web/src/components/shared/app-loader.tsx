import { ShieldCheck } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";

type AppLoaderProps = {
  message: string;
};

export function AppLoader({ message }: AppLoaderProps) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-lg border border-border bg-surface p-6 text-center shadow-card">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary">
          <ShieldCheck className="h-6 w-6" aria-hidden="true" />
        </span>
        <div className="mt-4 flex items-center justify-center gap-2 text-sm font-medium text-foreground">
          <Spinner className="text-primary" label={message} />
          <span>{message}</span>
        </div>
        <div className="mt-5 space-y-2">
          <div className="h-2 animate-pulse rounded bg-primary-soft" />
          <div className="mx-auto h-2 w-4/5 animate-pulse rounded bg-surface-muted" />
        </div>
      </div>
    </div>
  );
}
