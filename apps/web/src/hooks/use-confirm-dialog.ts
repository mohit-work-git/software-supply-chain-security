import { useCallback, useState } from "react";

type ConfirmRequest = {
  title: string;
  description: string;
  confirmLabel: string;
  resolve: (confirmed: boolean) => void;
};

export function useConfirmDialog() {
  const [pending, setPending] = useState<ConfirmRequest | null>(null);

  function ask(title: string, description: string, confirmLabel: string) {
    return new Promise<boolean>((resolve) => {
      setPending({ title, description, confirmLabel, resolve });
    });
  }

  const close = useCallback((confirmed: boolean) => {
    setPending((current) => {
      current?.resolve(confirmed);
      return null;
    });
  }, []);

  const confirm = useCallback(() => close(true), [close]);
  const cancel = useCallback(() => close(false), [close]);

  return { pending, ask, confirm, cancel };
}
