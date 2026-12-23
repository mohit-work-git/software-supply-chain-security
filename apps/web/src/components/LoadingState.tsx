type LoadingStateProps = {
  message: string;
};

export function LoadingState({ message }: LoadingStateProps) {
  return (
    <p className="loading-state muted" role="status">
      {message}
    </p>
  );
}
