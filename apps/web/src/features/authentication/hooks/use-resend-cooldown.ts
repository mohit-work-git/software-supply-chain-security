import { useEffect, useState } from "react";
import { OTP_RESEND_COOLDOWN_SECONDS } from "@/app/config/constants";

export function useResendCooldown() {
  const [secondsRemaining, setSecondsRemaining] = useState(0);

  useEffect(() => {
    if (secondsRemaining <= 0) {
      return;
    }

    const timer = window.setTimeout(() => {
      setSecondsRemaining((current) => current - 1);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [secondsRemaining]);

  return {
    secondsRemaining,
    isCoolingDown: secondsRemaining > 0,
    startCooldown: () => setSecondsRemaining(OTP_RESEND_COOLDOWN_SECONDS),
  };
}
