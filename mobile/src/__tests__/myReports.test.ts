import { act, renderHook, waitFor } from '@testing-library/react-native';
import { api } from '../api/client';
import { useMyReports } from '../hooks/useMyReports';

jest.mock('../api/client', () => ({ api: { get: jest.fn() } }));
const get = jest.mocked(api.get);
const page = (ids: string[], more: boolean) => ({
  data: {
    data: {
      data: ids.map((reportId) => ({ reportId, status: 'pending' })),
      nextKey: more ? 'cursor-2' : null,
    },
  },
});

beforeEach(() => get.mockReset());

test('keeps deleted reports visible in the owner history during refresh', async () => {
  const deleted = {
    reportId: 'deleted-test',
    title: 'PRUEBA LOCAL HALO',
    status: 'deleted',
  };
  const response = { data: { data: { data: [deleted], nextKey: null } } };
  get.mockResolvedValueOnce(response).mockResolvedValueOnce(response);
  const { result } = renderHook(() => useMyReports([], []));
  await waitFor(() => expect(result.current.reports).toEqual([deleted]));
  act(() => result.current.refreshLive());
  await waitFor(() => expect(get).toHaveBeenCalledTimes(2));
  expect(result.current.reports).toEqual([deleted]);
});

test('loads pages once, applies filters and refreshes from page one', async () => {
  get
    .mockResolvedValueOnce(page(['a'], true))
    .mockResolvedValueOnce(page(['b'], false))
    .mockResolvedValueOnce(page(['c'], false))
    .mockResolvedValueOnce(page(['d'], false));
  const { result, rerender } = renderHook(
    ({ statuses, categories }: { statuses: string[]; categories: string[] }) =>
      useMyReports(statuses, categories),
    {
      initialProps: {
        statuses: [] as string[],
        categories: [] as string[],
      },
    }
  );
  await waitFor(() => expect(result.current.reports).toHaveLength(1));
  act(() => {
    result.current.loadMore();
    result.current.loadMore();
  });
  await waitFor(() =>
    expect(result.current.reports.map((r) => r.reportId)).toEqual(['a', 'b'])
  );
  expect(get).toHaveBeenCalledTimes(2);
  expect(get.mock.calls[1][1]?.params).toMatchObject({ lastKey: 'cursor-2' });
  rerender({
    statuses: ['resolved', 'pending'],
    categories: ['otros', 'incendio'],
  });
  await waitFor(() => expect(result.current.reports[0]?.reportId).toBe('c'));
  expect(get.mock.calls[2][1]?.params).toMatchObject({
    cursorMode: true,
    statuses: 'resolved,pending',
    categories: 'otros,incendio',
  });
  act(() => result.current.refresh());
  await waitFor(() => expect(result.current.reports[0]?.reportId).toBe('d'));
});
