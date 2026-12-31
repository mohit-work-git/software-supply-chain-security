import { useEffect } from "react";
import { X } from "lucide-react";
import { APP_STRINGS } from "@/app/config/strings";
import { Button } from "@/components/ui/button";

const TOAST_DISMISS_MS = 5000;

type ToastProps = {
  message: string;
  onDismiss: () => void;
};

export function Toast({ message, onDismiss }: ToastProps) {
  useEffect(() => {
    const timeoutId = window.setTimeout(onDismiss, TOAST_DISMISS_MS);
    return () => window.clearTimeout(timeoutId);
  }, [message, onDismiss]);

  return (
    <div
      role="status"
      className="fixed right-4 top-20 z-50 flex w-[min(100%-2rem,22rem)] items-start gap-3 rounded-lg border border-danger/30 bg-surface px-4 py-3 text-sm text-foreground shadow-card"
    >
      <p className="flex-1 font-medium text-danger">{message}</p>
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        aria-label={APP_STRINGS.dismiss}
        onClick={onDismiss}
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </Button>
    </div>
  );
}
