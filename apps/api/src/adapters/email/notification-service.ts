export type NotificationMessage = {
  toEmail: string;
  title: string;
  body: string;
  html?: string;
};

export interface INotificationService {
  send(message: NotificationMessage): Promise<void>;
}
