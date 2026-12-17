import type { NavigatorScreenParams } from '@react-navigation/native';
import type { Coordinates } from '../api/dashboard';
import type { TextReportDraft } from '../chat/reportDraft';

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  VerifyEmail: { email: string };
};

export type MyReportsStackParamList = {
  MyReportsList: undefined;
  ReportDetail: { reportId: string; fromNotification?: boolean };
};

export type MainTabParamList = {
  Home: undefined;
  MyReports: NavigatorScreenParams<MyReportsStackParamList> | undefined;
  CreateReport:
    { coordinates?: Coordinates; draft?: TextReportDraft } | undefined;
  Chat: undefined;
  Profile: undefined;
};

export type SessionStatus = 'loading' | 'signedOut' | 'signedIn';
