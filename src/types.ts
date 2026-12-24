export type DayStatus = 'work' | 'off';

export type Theme = 'light' | 'dark';

/** null — считать по истории; 2 / 3 / 4 — ручной график на неделю */
export type ManualShiftsPerWeek = 2 | 3 | 4;

export interface ScheduleSettings {
  shiftsPerWeek: ManualShiftsPerWeek | null;
  /** Дни недели, в которые возможны смены (0 — Пн, 6 — Вс) */
  workdays: number[];
}

export const DEFAULT_SCHEDULE: ScheduleSettings = {
  shiftsPerWeek: null,
  workdays: [3, 4],
};

export interface DayEntry {
  status: DayStatus;
  /** Выручка за день (учитывается только для рабочего дня) */
  revenue: number;
  /** Подмена: фикс за смену увеличивается на 200 ₽ (700 → 900) */
  isSubstitution?: boolean;
}

/** Записи по дням, ключ — YYYY-MM-DD */
export type DaysMap = Record<string, DayEntry>;
