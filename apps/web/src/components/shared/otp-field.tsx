import type { InputHTMLAttributes } from "react";
import { OTP_LENGTH } from "@/app/config/constants";
import { FIELD_STRINGS } from "@/app/config/strings";
import { describedBy } from "@/components/shared/described-by";
import { FormField } from "@/components/shared/form-field";
import { Input } from "@/components/ui/input";

type OtpFieldProps = {
  id?: string;
  error?: string;
  disabled?: boolean;
  registration: InputHTMLAttributes<HTMLInputElement>;
};

export function OtpField({ id = "otp", error, disabled, registration }: OtpFieldProps) {
  return (
    <FormField
      id={id}
      label={FIELD_STRINGS.oneTimeCode}
      error={error}
      hint={FIELD_STRINGS.oneTimeCodeHint}
      required
    >
      <Input
        id={id}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={OTP_LENGTH}
        disabled={disabled}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy(id, error, FIELD_STRINGS.oneTimeCodeHint)}
        className="tracking-[0.4em]"
        {...registration}
      />
    </FormField>
  );
}
