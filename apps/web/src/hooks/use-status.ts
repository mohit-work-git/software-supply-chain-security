import { useState } from "react";
import { readErrorMessage } from "../api/client";

export function useStatus() {
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  async function run(action: () => Promise<void>) {
    setError("");
    setMessage("");
    setIsBusy(true);

    try {
      await action();
    } catch (caught) {
      setError(readErrorMessage(caught));
    } finally {
      setIsBusy(false);
    }
  }

  return { error, message, isBusy, setError, setMessage, run };
}
