import { create } from 'zustand';

export const useReportUpdates = create<{
  revision: number;
  notify: () => void;
}>((set) => ({
  revision: 0,
  notify: () => set((state) => ({ revision: state.revision + 1 })),
}));
