type AlertTarget = {
  userId: string;
  email: string;
  findingId?: string;
  title: string;
};

export class AlertService {
  async notifyNewAdvisory(_target: AlertTarget): Promise<void> {}

  async notifyUnresolved(_target: AlertTarget): Promise<void> {}

  async notifyScanFailed(_target: AlertTarget): Promise<void> {}

  async notifyUser(_target: AlertTarget): Promise<void> {}
}
