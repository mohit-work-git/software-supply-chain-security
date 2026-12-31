export type HealthResponseDto = {
  status: "ok" | "error";
  service: string;
  database: "up" | "down";
};
