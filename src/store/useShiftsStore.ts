import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_SCHEDULE, type DaysMap, type DayStatus, type ScheduleSettings, type Theme } from '../types';

interface ShiftsState {
  days: DaysMap;
  theme: Theme;
  schedule: ScheduleSettings;
  setStatus: (dateKey: string, status: DayStatus) => void;
  setRevenue: (dateKey: string, revenue: number) => void;
  setSubstitution: (dateKey: string, isSubstitution: boolean) => void;
  clearDay: (dateKey: string) => void;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  setSchedule: (
    patch: Partial<ScheduleSettings> | ((prev: ScheduleSettings) => Partial<ScheduleSettings>),
  ) => void;
}

function getInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'light';
  const stored = window.localStorage.getItem('shifts-calc-theme');
  if (stored === 'light' || stored === 'dark') return stored;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export const useShiftsStore = create<ShiftsState>()(
  persist(
    (set) => ({
      days: {},
      theme: getInitialTheme(),
      schedule: DEFAULT_SCHEDULE,

      setStatus: (dateKey, status) =>
        set((state) => {
          const prev = state.days[dateKey];
          const next: DaysMap = { ...state.days };

          // Повторное нажатие на активный тумблер — снимаем отметку
          if (prev?.status === status) {
            delete next[dateKey];
            return { days: next };
          }

          if (status === 'off') {
            next[dateKey] = { status: 'off', revenue: prev?.revenue ?? 0, isSubstitution: false };
          } else {
            next[dateKey] = { status: 'work', revenue: prev?.revenue ?? 0, isSubstitution: false };
          }
          return { days: next };
        }),

      setSubstitution: (dateKey, isSubstitution) =>
        set((state) => {
          const prev = state.days[dateKey];
          if (!prev || prev.status !== 'work') return state;
          if (!!prev.isSubstitution === isSubstitution) return state;
          return {
            days: {
              ...state.days,
              [dateKey]: { ...prev, isSubstitution },
            },
          };
        }),

      setRevenue: (dateKey, revenue) =>
        set((state) => {
          const prev = state.days[dateKey];
          if (!prev || prev.status !== 'work') return state;
          const clean = Math.max(0, Math.round(revenue || 0));
          if (clean === prev.revenue) return state;
          return {
            days: {
              ...state.days,
              [dateKey]: { ...prev, revenue: clean },
            },
          };
        }),

      clearDay: (dateKey) =>
        set((state) => {
          if (!state.days[dateKey]) return state;
          const next: DaysMap = { ...state.days };
          delete next[dateKey];
          return { days: next };
        }),

      setTheme: (theme) => set({ theme }),

      setSchedule: (patch) =>
        set((state) => ({
          schedule: {
            ...state.schedule,
            ...(typeof patch === 'function' ? patch(state.schedule) : patch),
          },
        })),

      toggleTheme: () =>
        set((state) => {
          const next: Theme = state.theme === 'dark' ? 'light' : 'dark';
          try {
            window.localStorage.setItem('shifts-calc-theme', next);
          } catch {
            // ignore
          }
          return { theme: next };
        }),
    }),
    {
      name: 'shifts-calc-v1',
      version: 1,
      partialize: (state) => ({ days: state.days, theme: state.theme, schedule: state.schedule }),
    },
  ),
);
