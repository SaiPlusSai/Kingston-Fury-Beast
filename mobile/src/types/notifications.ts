export type NotificationEventType =
  | 'REPORT_STATUS_UPDATED'
  | 'REPORT_CREATED'
  | 'EMERGENCY_ALERT'
  | 'SUPPORT_REPLY';

export type NotificationPermissionState = 'undetermined' | 'granted' | 'denied';

export type NotificationNavigationTarget =
  | {
      screen: 'ReportDetail';
      params: { reportId: string; fromNotification: true };
    }
  | {
      screen: 'Chat';
    }
  | {
      screen: 'Home';
    };

export type ForegroundNotificationBanner = {
  id: string;
  title: string;
  body: string;
  target: NotificationNavigationTarget | null;
  receivedAt: number;
};

export type PushRegistrationStatus =
  | 'idle'
  | 'registering'
  | 'registered'
  | 'denied'
  | 'unsupported'
  | 'missing-project-id'
  | 'error';
