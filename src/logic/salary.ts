import type { DayEntry } from '../types';

/** Фиксированная выплата за рабочий день */
export const FIXED_PER_SHIFT = 700;

/** Дополнительно к фиксу, если день отмечен как подмена */
export const SUBSTITUTION_EXTRA = 200;

/** Фикс за смену с учётом подмены (700 ₽, +200 ₽ для подмены) */
export function getFixedPay(entry?: DayEntry): number {
  if (!entry || entry.status !== 'work') return 0;
  return FIXED_PER_SHIFT + (entry.isSubstitution ? SUBSTITUTION_EXTRA : 0);
}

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
  const fixed = getFixedPay(entry);
  const percent = Math.round((revenue * REVENUE_PERCENT) / 100);
  return { fixed, percent, total: fixed + percent, revenue };
}

export function calcDayPay(entry?: DayEntry): number {
  return calcDayBreakdown(entry).total;
}
