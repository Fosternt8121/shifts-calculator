export type DayStatus = 'work' | 'off';

export type Theme = 'light' | 'dark';

export interface DayEntry {
  status: DayStatus;
  /** Выручка за день (учитывается только для рабочего дня) */
  revenue: number;
}

/** Записи по дням, ключ — YYYY-MM-DD */
export type DaysMap = Record<string, DayEntry>;
