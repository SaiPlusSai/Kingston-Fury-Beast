import { createNavigationContainerRef } from '@react-navigation/native';
import type { MainTabParamList } from '../types/navigation';
import type { NotificationNavigationTarget } from '../types/notifications';

export const navigationRef = createNavigationContainerRef<MainTabParamList>();

export function navigateToNotificationTarget(
  target: NotificationNavigationTarget
): boolean {
  if (!navigationRef.isReady()) return false;

  if (target.screen === 'ReportDetail') {
    navigationRef.navigate('MyReports', {
      screen: 'ReportDetail',
      params: target.params,
    });
    return true;
  }

  if (target.screen === 'Chat') {
    navigationRef.navigate('Chat');
    return true;
  }

  navigationRef.navigate('Home');
  return true;
}
