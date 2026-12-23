export const WEEKDAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'] as const;

export const WEEKDAYS_FULL = [
  'понедельник',
  'вторник',
  'среда',
  'четверг',
  'пятница',
  'суббота',
  'воскресенье',
] as const;

export const MONTHS_NOM = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
] as const;

export const MONTHS_GEN = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
] as const;

/** Названия месяцев в нижнем регистре — «за декабрь», «на декабрь» */
export const MONTHS_ACC = MONTHS_NOM.map((m) => m.toLowerCase());

export const NBSP = '\u00A0';

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function toMonthKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function parseMonthKey(key: string): { year: number; month: number } {
  const [y, m] = key.split('-').map(Number);
  return { year: y, month: m - 1 };
}

export function monthKeyFromParts(year: number, month: number): string {
  return `${year}-${pad2(month + 1)}`;
}

export function addMonths(key: string, delta: number): string {
  const { year, month } = parseMonthKey(key);
  return monthKeyFromParts(year, month + delta);
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

/** 0 — понедельник, 6 — воскресенье */
export function getWeekdayIndex(date: Date): number {
  return (date.getDay() + 6) % 7;
}

export function getWeekdayIndexFromKey(key: string): number {
  return getWeekdayIndex(parseDateKey(key));
}

export function formatDayTitle(key: string): string {
  const d = parseDateKey(key);
  return `${d.getDate()} ${MONTHS_GEN[d.getMonth()]}, ${WEEKDAYS_FULL[getWeekdayIndex(d)]}`;
}

export function formatDayShort(key: string): string {
  const d = parseDateKey(key);
  return `${d.getDate()} ${MONTHS_GEN[d.getMonth()]}`;
}

export function formatMonthTitle(key: string): string {
  const { year, month } = parseMonthKey(key);
  return `${MONTHS_NOM[month]} ${year}`;
}

export function formatMonthNominative(key: string): { month: string; year: number } {
  const { year, month } = parseMonthKey(key);
  return { month: MONTHS_NOM[month], year };
}

export interface CalendarCell {
  key: string;
  day: number;
  inMonth: boolean;
  isToday: boolean;
  isWeekend: boolean;
  isFuture: boolean;
  weekday: number;
}

/** Сетка месяца: всегда 6 недель (42 ячейки), неделя начинается с понедельника */
export function getMonthMatrix(monthKey: string, today: Date = new Date()): CalendarCell[] {
  const { year, month } = parseMonthKey(monthKey);
  const first = new Date(year, month, 1);
  const offset = getWeekdayIndex(first);
  const todayK = toDateKey(today);
  const cells: CalendarCell[] = [];

  for (let i = 0; i < 42; i += 1) {
    const d = new Date(year, month, 1 - offset + i);
    const key = toDateKey(d);
    const weekday = getWeekdayIndex(d);
    cells.push({
      key,
      day: d.getDate(),
      inMonth: d.getMonth() === month && d.getFullYear() === year,
      isToday: key === todayK,
      isWeekend: weekday >= 5,
      isFuture: key > todayK,
      weekday,
    });
  }
  return cells;
}

const numberFormatter = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });

export function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return '0';
  return numberFormatter.format(Math.round(n));
}

export function formatMoney(n: number): string {
  return `${formatNumber(n)}${NBSP}₽`;
}

/** Компактные суммы для ячеек календаря и графиков: 700 → «700», 1250 → «1,3к», 12500 → «12,5к» */
export function formatCompactMoney(n: number): string {
  const v = Math.round(Math.abs(n));
  const sign = n < 0 ? '−' : '';
  if (v < 1000) return `${sign}${v}`;
  const k = v / 1000;
  const s = k >= 100 ? String(Math.round(k)) : k.toFixed(1).replace('.', ',').replace(',0', '');
  return `${sign}${s}к`;
}

export function formatDecimal(n: number, digits = 1): string {
  if (!Number.isFinite(n)) return '0';
  return n.toFixed(digits).replace('.', ',');
}

export function plural(n: number, forms: [string, string, string]): string {
  const abs = Math.abs(Math.trunc(n)) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return forms[2];
  if (last > 1 && last < 5) return forms[1];
  if (last === 1) return forms[0];
  return forms[2];
}

export function pluralShifts(n: number): string {
  return `${formatNumber(n)} ${plural(n, ['смена', 'смены', 'смен'])}`;
}

export function pluralDays(n: number): string {
  return `${formatNumber(n)} ${plural(n, ['день', 'дня', 'дней'])}`;
}

export function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
