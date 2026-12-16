import { create } from 'zustand';
import type {
  ForegroundNotificationBanner,
  NotificationNavigationTarget,
  NotificationPermissionState,
  PushRegistrationStatus,
} from '../types/notifications';

type NotificationState = {
  permissionStatus: NotificationPermissionState;
  canAskAgain: boolean;
  pushStatus: PushRegistrationStatus;
  pushStatusDetail: string | null;
  banner: ForegroundNotificationBanner | null;
  pendingTarget: NotificationNavigationTarget | null;
  setPermissionState: (
    status: NotificationPermissionState,
    canAskAgain: boolean
  ) => void;
  setPushStatus: (
    status: PushRegistrationStatus,
    detail?: string | null
  ) => void;
  showBanner: (banner: ForegroundNotificationBanner) => void;
  dismissBanner: () => void;
  setPendingTarget: (target: NotificationNavigationTarget | null) => void;
  clearPendingTarget: () => void;
  reset: () => void;
};

export const useNotificationStore = create<NotificationState>((set) => ({
  permissionStatus: 'undetermined',
  canAskAgain: true,
  pushStatus: 'idle',
  pushStatusDetail: null,
  banner: null,
  pendingTarget: null,
  setPermissionState: (permissionStatus, canAskAgain) =>
    set({ permissionStatus, canAskAgain }),
  setPushStatus: (pushStatus, detail = null) =>
    set({ pushStatus, pushStatusDetail: detail }),
  showBanner: (banner) => set({ banner }),
  dismissBanner: () => set({ banner: null }),
  setPendingTarget: (pendingTarget) => set({ pendingTarget }),
  clearPendingTarget: () => set({ pendingTarget: null }),
  reset: () =>
    set({
      pushStatus: 'idle',
      pushStatusDetail: null,
      banner: null,
      pendingTarget: null,
    }),
}));
