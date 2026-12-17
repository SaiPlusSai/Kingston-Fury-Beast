import { act, renderHook } from '@testing-library/react-native';
import { useForegroundRefresh } from '../hooks/useForegroundRefresh';
import { useReportUpdates } from '../store/useReportUpdates';

test('refreshes on report events and periodically while active', () => {
  jest.useFakeTimers();
  const refresh = jest.fn();
  const { unmount } = renderHook(() => useForegroundRefresh(refresh, 45000));
  expect(refresh).not.toHaveBeenCalled();
  act(() => useReportUpdates.getState().notify());
  expect(refresh).toHaveBeenCalledTimes(1);
  act(() => jest.advanceTimersByTime(45000));
  expect(refresh).toHaveBeenCalledTimes(2);
  unmount();
  act(() => jest.advanceTimersByTime(90000));
  expect(refresh).toHaveBeenCalledTimes(2);
  jest.useRealTimers();
});
