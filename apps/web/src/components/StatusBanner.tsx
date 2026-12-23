type StatusBannerProps = {
  message: string;
  tone: "info" | "error" | "success";
};

export function StatusBanner({ message, tone }: StatusBannerProps) {
  if (!message) {
    return null;
  }

  return (
    <p className={`status status-${tone}`} role={tone === "error" ? "alert" : "status"}>
      {message}
    </p>
  );
}
