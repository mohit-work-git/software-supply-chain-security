export type NotificationMessage = {
  toEmail: string;
  title: string;
  body: string;
};

export interface INotificationService {
  send(message: NotificationMessage): Promise<void>;
}
