import type { ButtonHTMLAttributes, Ref } from "react";

export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost" | "link";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  isBusy?: boolean;
  busyLabel?: string;
  ref?: Ref<HTMLButtonElement>;
};

export function Button({
  variant = "primary",
  isBusy = false,
  busyLabel,
  disabled,
  children,
  className,
  type = "button",
  ref,
  ...props
}: ButtonProps) {
  const classes = ["btn", `btn-${variant}`, className].filter(Boolean).join(" ");

  return (
    <button
      {...props}
      ref={ref}
      type={type}
      className={classes}
      disabled={disabled || isBusy}
      aria-busy={isBusy}
    >
      {isBusy && busyLabel ? busyLabel : children}
    </button>
  );
}
