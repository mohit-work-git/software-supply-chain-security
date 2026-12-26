import type { AlertChannel } from "../../enums/alert-channel.js";

export type AlertDto = {
  id: string;
  findingId: string | null;
  channel: AlertChannel;
  title: string;
  createdAt: string;
  readAt: string | null;
};
