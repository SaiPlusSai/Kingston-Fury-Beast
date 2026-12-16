import type { NotificationResponse } from 'expo-notifications';
import {
  navigateToNotificationTarget,
  navigationRef,
} from '../navigation/navigationRef';
import { useAuthStore } from '../store/useAuthStore';
import { useNotificationStore } from '../store/useNotificationStore';
import type { NotificationNavigationTarget } from '../types/notifications';

const ALLOWED_SCHEME = 'com.kingstonfurybeast.halo';
const REPORT_ID_REGEX = /^[A-Za-z0-9_-]{1,100}$/;
const ALLOWED_EVENTS = new Set([
  'REPORT_STATUS_UPDATED',
  'REPORT_CREATED',
  'EMERGENCY_ALERT',
  'SUPPORT_REPLY',
  'update',
  'info',
  'alert',
]);

const processedResponseKeys = new Set<string>();
const MAX_PROCESSED_CACHE = 100;

function rememberProcessedKey(key: string): boolean {
  if (processedResponseKeys.has(key)) return false;
  if (processedResponseKeys.size >= MAX_PROCESSED_CACHE) {
    const oldest = processedResponseKeys.values().next().value;
    if (oldest) processedResponseKeys.delete(oldest);
  }
  processedResponseKeys.add(key);
  return true;
}

export function isValidReportId(value: unknown): value is string {
  return typeof value === 'string' && REPORT_ID_REGEX.test(value.trim());
}

function parseDeepLinkUrl(rawUrl: string): NotificationNavigationTarget | null {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }

  if (parsed.protocol !== `${ALLOWED_SCHEME}:`) {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  const segments = parsed.pathname
    .split('/')
    .map((part) => part.trim())
    .filter(Boolean);

  if (host === 'reports' && segments.length === 1) {
    let reportId: string;
    try {
      reportId = decodeURIComponent(segments[0]).trim();
    } catch {
      return null;
    }
    if (!isValidReportId(reportId)) return null;
    return {
      screen: 'ReportDetail',
      params: { reportId, fromNotification: true },
    };
  }

  if (host === '' && segments.length === 2 && segments[0] === 'reports') {
    let reportId: string;
    try {
      reportId = decodeURIComponent(segments[1]).trim();
    } catch {
      return null;
    }
    if (!isValidReportId(reportId)) return null;
    return {
      screen: 'ReportDetail',
      params: { reportId, fromNotification: true },
    };
  }

  if (host === 'chat' && segments.length === 0) {
    return { screen: 'Chat' };
  }

  if (host === 'home' && segments.length === 0) {
    return { screen: 'Home' };
  }

  return null;
}

export function parseNotificationTarget(
  rawData: unknown
): NotificationNavigationTarget | null {
  if (!rawData || typeof rawData !== 'object' || Array.isArray(rawData)) {
    return null;
  }

  const data = rawData as Record<string, unknown>;

  if (typeof data.url === 'string' && data.url.trim().length > 0) {
    return parseDeepLinkUrl(data.url.trim());
  }

  const eventName =
    typeof data.event === 'string'
      ? data.event
      : typeof data.type === 'string'
        ? data.type
        : undefined;

  if (eventName && !ALLOWED_EVENTS.has(eventName)) {
    return null;
  }

  const nestedMetadata =
    data.metadata && typeof data.metadata === 'object'
      ? (data.metadata as Record<string, unknown>)
      : null;

  const nestedData =
    data.data && typeof data.data === 'object'
      ? (data.data as Record<string, unknown>)
      : null;

  const candidateReportId =
    data.reportId ?? nestedMetadata?.reportId ?? nestedData?.reportId;

  if (candidateReportId !== undefined) {
    if (!isValidReportId(candidateReportId)) return null;
    return {
      screen: 'ReportDetail',
      params: {
        reportId: candidateReportId.trim(),
        fromNotification: true,
      },
    };
  }

  if (eventName === 'SUPPORT_REPLY') {
    return { screen: 'Chat' };
  }

  if (eventName === 'EMERGENCY_ALERT') {
    return { screen: 'Home' };
  }

  return null;
}

function isSessionReady(): boolean {
  const { loading, session } = useAuthStore.getState();
  return !loading && Boolean(session);
}

export function routeNotificationTarget(
  target: NotificationNavigationTarget
): boolean {
  if (isSessionReady() && navigationRef.isReady()) {
    return navigateToNotificationTarget(target);
  }

  useNotificationStore.getState().setPendingTarget(target);
  return false;
}

export function flushPendingNotificationTarget(): boolean {
  const pending = useNotificationStore.getState().pendingTarget;

  if (!isSessionReady() || !pending || !navigationRef.isReady()) {
    return false;
  }

  useNotificationStore.getState().clearPendingTarget();
  return navigateToNotificationTarget(pending);
}

export function handleNotificationResponse(
  response: NotificationResponse | null
): boolean {
  if (!response?.notification?.request) return false;

  const identifier = response.notification.request.identifier || 'unknown';
  const action = response.actionIdentifier || 'default';
  const date = response.notification.date ?? 0;
  const dedupeKey = `${identifier}:${date}:${action}`;

  if (!rememberProcessedKey(dedupeKey)) {
    return false;
  }

  const target = parseNotificationTarget(
    response.notification.request.content?.data
  );
  if (!target) {
    return false;
  }

  return routeNotificationTarget(target);
}

export function resetProcessedNotificationsForTests(): void {
  processedResponseKeys.clear();
}
