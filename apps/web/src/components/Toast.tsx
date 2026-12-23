type ToastProps = {
  message: string;
};

export function Toast({ message }: ToastProps) {
  return (
    <p className="toast toast-error" role="alert">
      {message}
    </p>
  );
}
