import React from 'react';
import { act, create } from 'react-test-renderer';
import { glassTabs } from '../src/navigation/GlassTabBar';
import { AuthStack } from '../src/navigation/AuthStack';
import { MainTabs } from '../src/navigation/MainTabs';
import { MyReportsStack } from '../src/navigation/MyReportsStack';
import { RootNavigator } from '../src/navigation/RootNavigator';
import { SplashScreen } from '../src/screens/SplashScreen';
import { HomeScreen } from '../src/screens/HomeScreen';
import { CreateReportScreen } from '../src/screens/CreateReportScreen';
import { ProfileScreen } from '../src/screens/ProfileScreen';

jest.mock('@react-navigation/native', () => ({
  DefaultTheme: { colors: {} },
  NavigationContainer: 'NavigationContainer',
  createNavigationContainerRef: () => ({
    isReady: jest.fn(() => false),
    navigate: jest.fn(),
  }),
}));
jest.mock('@react-navigation/native-stack', () => ({
  createNativeStackNavigator: () => ({ Navigator: 'Stack', Screen: 'Screen' }),
}));
jest.mock('@react-navigation/bottom-tabs', () => ({
  createBottomTabNavigator: () => ({ Navigator: 'Tabs', Screen: 'Screen' }),
}));
jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('expo-blur', () => ({
  BlurTargetView: 'BlurTargetView',
  BlurView: 'BlurView',
}));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('../src/chat/ChatConnectionProvider', () => ({
  ChatConnectionProvider: ({ children }) => children,
}));
jest.mock('../src/guidance/GuideProvider', () => ({
  GuideProvider: ({ children }) => children,
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ bottom: 0 }),
}));
jest.mock('../src/theme', () => {
  const actual = jest.requireActual('../src/theme');
  return {
    ...actual,
    useHaloTheme: () => ({
      colors: actual.colors,
      ui: actual.ui,
      mode: 'light',
    }),
    useHaloStyles: (makeStyles) => ({
      colors: actual.colors,
      ui: actual.ui,
      mode: 'light',
      styles: makeStyles(actual.colors, actual.ui),
    }),
  };
});
jest.mock('../src/store/useAuthStore', () => ({ useAuthStore: jest.fn() }));
jest.mock('../src/api/client', () => ({ api: { get: jest.fn() } }));
jest.mock('../src/hooks/useNetworkStatus', () => ({
  useNetworkStatus: jest.fn(() => true),
}));
jest.mock('../src/screens/ChatScreen', () => ({ ChatScreen: 'ChatScreen' }));
jest.mock('../src/screens/HomeScreen', () => ({ HomeScreen: 'HomeScreen' }));
jest.mock('../src/navigation/MyReportsStack', () => ({
  MyReportsStack: 'MyReportsStack',
}));
jest.mock('../src/screens/CreateReportScreen', () => ({
  CreateReportScreen: 'CreateReportScreen',
}));
jest.mock('../src/screens/ProfileScreen', () => ({
  ProfileScreen: 'ProfileScreen',
}));
jest.mock('../src/screens/LoginScreen', () => ({ LoginScreen: 'LoginScreen' }));
jest.mock('../src/screens/RegisterScreen', () => ({
  RegisterScreen: 'RegisterScreen',
}));
jest.mock('react-native', () => ({
  ActivityIndicator: 'ActivityIndicator',
  Platform: { OS: 'android', select: (spec) => spec.android ?? spec.default },
  StyleSheet: { create: (styles) => styles },
  Text: 'Text',
  View: 'View',
  Keyboard: { addListener: () => ({ remove: jest.fn() }) },
  useWindowDimensions: () => ({ fontScale: 1 }),
}));

test('keeps the splash visible while session restoration is pending', () => {
  expect(RootNavigator({ sessionStatus: 'loading' }).type).toBe(SplashScreen);
});

test('starts the public stack at Login with the existing three routes', () => {
  const { props } = AuthStack();
  expect(props.initialRouteName).toBe('Login');
  expect(props.children.map((screen) => screen.props.name)).toEqual([
    'Login',
    'Register',
    'VerifyEmail',
  ]);
});

test('switches session trees using distinct keys to discard prior history', () => {
  const publicTree = RootNavigator({ sessionStatus: 'signedOut' });
  const privateTree = RootNavigator({ sessionStatus: 'signedIn' });
  expect(publicTree.props.children.type).toBe(AuthStack);
  expect(privateTree.props.children.type).toBe(MainTabs);
  expect(publicTree.key).not.toBe(privateTree.key);
});

test('keeps the five tabs, labels and focus icons', () => {
  let renderer;
  act(() => {
    renderer = create(React.createElement(MainTabs));
  });
  const { props } = renderer.root.findByType('Tabs');
  expect(props.initialRouteName).toBe('Home');
  expect(props.children[0].props.component).toBe(HomeScreen);
  expect(
    props.children.find((screen) => screen.props.name === 'MyReports').props
      .component
  ).toBe(MyReportsStack);
  expect(
    props.children.find((screen) => screen.props.name === 'CreateReport').props
      .component
  ).toBe(CreateReportScreen);
  expect(
    props.children.find((screen) => screen.props.name === 'Profile').props
      .component
  ).toBe(ProfileScreen);
  expect(props.children.map((screen) => screen.props.name)).toEqual([
    'Home',
    'MyReports',
    'CreateReport',
    'Chat',
    'Profile',
  ]);
  for (const {
    props: { name },
  } of props.children) {
    const options = props.screenOptions({ route: { name } });
    expect(options.title).toBeTruthy();
    expect(glassTabs[name].label).toBeTruthy();
    expect(glassTabs[name].active).not.toBe(glassTabs[name].idle);
  }
  act(() => renderer.unmount());
});
