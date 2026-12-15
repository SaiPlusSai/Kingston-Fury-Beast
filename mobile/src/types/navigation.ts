export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  VerifyEmail: { email: string };
};

export type MainTabParamList = {
  Home: undefined;
  MyReports: undefined;
  CreateReport: undefined;
  Chat: undefined;
  Profile: undefined;
};

export type SessionStatus = 'loading' | 'signedOut' | 'signedIn';
