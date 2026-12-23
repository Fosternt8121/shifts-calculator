import type { DayEntry } from '../types';

/** Фиксированная выплата за рабочий день */
export const FIXED_PER_SHIFT = 700;

/** Процент от выручки, который идёт в зарплату */
export const REVENUE_PERCENT = 5;

export interface DayBreakdown {
  fixed: number;
  percent: number;
  total: number;
  revenue: number;
}

export function calcDayBreakdown(entry?: DayEntry): DayBreakdown {
  if (!entry || entry.status !== 'work') {
    return { fixed: 0, percent: 0, total: 0, revenue: 0 };
  }
  const revenue = Math.max(0, Math.round(entry.revenue || 0));
  const fixed = FIXED_PER_SHIFT;
  const percent = Math.round((revenue * REVENUE_PERCENT) / 100);
  return { fixed, percent, total: fixed + percent, revenue };
}

export function calcDayPay(entry?: DayEntry): number {
  return calcDayBreakdown(entry).total;
}
