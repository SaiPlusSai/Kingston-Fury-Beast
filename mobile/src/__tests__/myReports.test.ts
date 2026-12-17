import { act, renderHook, waitFor } from '@testing-library/react-native';
import { api } from '../api/client';
import { useMyReports } from '../hooks/useMyReports';

jest.mock('../api/client', () => ({ api: { get: jest.fn() } }));
const get = jest.mocked(api.get);
const page = (ids: string[], more: boolean) => ({
  data: {
    data: {
      data: ids.map((reportId) => ({ reportId, status: 'pending' })),
      pagination: { hasNextPage: more },
    },
  },
});

beforeEach(() => get.mockReset());

test('loads pages once, applies filters and refreshes from page one', async () => {
  get
    .mockResolvedValueOnce(page(['a'], true))
    .mockResolvedValueOnce(page(['b'], false))
    .mockResolvedValueOnce(page(['c'], false))
    .mockResolvedValueOnce(page(['d'], false));
  const { result, rerender } = renderHook(
    ({ status, category }: { status?: string; category?: string }) =>
      useMyReports(status, category),
    {
      initialProps: {
        status: undefined as string | undefined,
        category: undefined as string | undefined,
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
  rerender({ status: 'resolved', category: 'otros' });
  await waitFor(() => expect(result.current.reports[0]?.reportId).toBe('c'));
  expect(get.mock.calls[2][1]?.params).toMatchObject({
    page: 1,
    status: 'resolved',
    category: 'otros',
  });
  act(() => result.current.refresh());
  await waitFor(() => expect(result.current.reports[0]?.reportId).toBe('d'));
});
