import { Eye, EyeOff } from "lucide-react";
import { useState, type InputHTMLAttributes } from "react";
import { APP_STRINGS } from "@/app/config/strings";
import { describedBy } from "@/components/shared/described-by";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type PasswordFieldProps = {
  id: string;
  label: string;
  error?: string;
  autoComplete: string;
  disabled?: boolean;
  registration: InputHTMLAttributes<HTMLInputElement>;
};

export function PasswordField({
  id,
  label,
  error,
  autoComplete,
  disabled,
  registration,
}: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <FormField id={id} label={label} error={error} required>
      <div className="relative">
        <Input
          id={id}
          type={isVisible ? "text" : "password"}
          autoComplete={autoComplete}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy(id, error)}
          className="pr-11"
          {...registration}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute top-0 right-0"
          aria-label={isVisible ? APP_STRINGS.hidePassword : APP_STRINGS.showPassword}
          aria-pressed={isVisible}
          onClick={() => setIsVisible((current) => !current)}
        >
          {isVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </Button>
      </div>
    </FormField>
  );
}
