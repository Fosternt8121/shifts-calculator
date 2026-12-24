import { DEFAULT_SCHEDULE, type DaysMap, type ScheduleSettings } from '../types';
import {
  daysInMonth,
  getWeekdayIndex,
  getWeekdayIndexFromKey,
  parseDateKey,
  parseMonthKey,
  plural,
  toDateKey,
  toMonthKey,
} from './dates';
import { FIXED_PER_SHIFT, SUBSTITUTION_EXTRA, calcDayPay } from './salary';

export interface MonthStats {
  monthKey: string;
  workDays: number;
  offDays: number;
  markedDays: number;
  totalRevenue: number;
  fixedTotal: number;
  percentTotal: number;
  totalPay: number;
  avgPayPerShift: number;
  avgRevenuePerShift: number;
  bestDay: { key: string; pay: number } | null;
}

export function getMonthStats(days: DaysMap, monthKey: string): MonthStats {
  let workDays = 0;
  let offDays = 0;
  let totalRevenue = 0;
  let totalPay = 0;
  let bestDay: { key: string; pay: number } | null = null;
  let substitutionDays = 0;
  const prefix = `${monthKey}-`;

  for (const [key, entry] of Object.entries(days)) {
    if (!key.startsWith(prefix) || !entry) continue;
    if (entry.status === 'work') {
      if (entry.isSubstitution) substitutionDays += 1;
      const pay = calcDayPay(entry);
      workDays += 1;
      totalRevenue += Math.max(0, entry.revenue || 0);
      totalPay += pay;
      if (!bestDay || pay > bestDay.pay) bestDay = { key, pay };
    } else if (entry.status === 'off') {
      offDays += 1;
    }
  }

  const fixedTotal = workDays * FIXED_PER_SHIFT + substitutionDays * SUBSTITUTION_EXTRA;
  return {
    monthKey,
    workDays,
    offDays,
    markedDays: workDays + offDays,
    totalRevenue,
    fixedTotal,
    percentTotal: totalPay - fixedTotal,
    totalPay,
    avgPayPerShift: workDays > 0 ? totalPay / workDays : 0,
    avgRevenuePerShift: workDays > 0 ? totalRevenue / workDays : 0,
    bestDay,
  };
}

export interface MonthSummary {
  monthKey: string;
  stats: MonthStats;
}

export function getMonthSummaries(days: DaysMap): MonthSummary[] {
  const keys = new Set<string>();
  for (const key of Object.keys(days)) keys.add(key.slice(0, 7));
  return [...keys]
    .map((monthKey) => ({ monthKey, stats: getMonthStats(days, monthKey) }))
    .filter((s) => s.stats.markedDays > 0)
    .sort((a, b) => (a.monthKey < b.monthKey ? 1 : -1));
}

export interface WeekdayStat {
  weekday: number;
  avgRevenue: number;
  avgPay: number;
  shifts: number;
  /** Вероятность, что в этот день недели будет смена (0..1) */
  workRate: number;
  possibleDays: number;
}

export interface Forecast {
  monthKey: string;
  /** Уже заработано (все отмеченные рабочие дни текущего месяца) */
  earned: number;
  /** Ожидание по оставшимся дням без отметок */
  remainingForecast: number;
  /** Итоговый прогноз: earned + remainingForecast */
  total: number;
  remainingDays: number;
  expectedShiftsRemaining: number;
  avgPayPerShift: number;
  avgRevenuePerShift: number;
  workRate: number;
  /** Среднее число смен за неделю (или выбранный график) */
  shiftsPerWeek: number;
  shiftsPerWeekSource: 'manual' | 'history' | 'none';
  /** Фактический разброс смен по неделям (например, от 2 до 4) */
  shiftsPerWeekMin: number;
  shiftsPerWeekMax: number;
  /** Дни недели, в которые возможны смены по графику */
  workdays: number[];
  historyMonths: number;
  historyShifts: number;
  totalShifts: number;
  totalRevenue: number;
  hasHistory: boolean;
  hasAnyData: boolean;
  method: 'history' | 'current' | 'none';
  confidence: 'low' | 'medium' | 'high';
  weekdayStats: WeekdayStat[];
  bestWeekday: number | null;
  explanation: string;
}

interface Observation {
  weekday: number;
  worked: boolean;
  pay: number;
  revenue: number;
}

function padDay(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** N рабочих дней подряд перед выходными (Сб–Вс): 2 → Чт,Пт; 3 → Ср,Чт,Пт; 4 → Вт..Пт */
export function getPresetWorkdays(count: 2 | 3 | 4): number[] {
  return Array.from({ length: count }, (_, i) => 5 - count + i);
}

export interface WeeklyShiftStats {
  average: number;
  min: number;
  max: number;
  weeks: number;
}

/** Фактическое число смен в неделю: группируем отмеченные дни по неделям (Пн–Вс) */
export function getWeeklyShiftStats(days: DaysMap, today: Date = new Date()): WeeklyShiftStats {
  const todayK = toDateKey(today);
  const weeks = new Map<string, { work: number; marked: number }>();

  for (const [key, entry] of Object.entries(days)) {
    if (!entry || key > todayK) continue;
    const d = parseDateKey(key);
    d.setDate(d.getDate() - getWeekdayIndex(d));
    const weekKey = toDateKey(d);
    const bucket = weeks.get(weekKey) ?? { work: 0, marked: 0 };
    bucket.marked += 1;
    if (entry.status === 'work') bucket.work += 1;
    weeks.set(weekKey, bucket);
  }

  const counts = [...weeks.values()].map((w) => w.work);
  if (counts.length === 0) return { average: 0, min: 0, max: 0, weeks: 0 };
  return {
    average: counts.reduce((a, b) => a + b, 0) / counts.length,
    min: Math.min(...counts),
    max: Math.max(...counts),
    weeks: counts.length,
  };
}

/** Масштабируем вероятности дней недели так, чтобы сумма = target, с ограничением p ≤ 1 */
function scaleRatesToTarget(rates: number[], target: number): number[] {
  const n = rates.length;
  if (n === 0) return [];
  const total = rates.reduce((a, b) => a + b, 0);
  const p = total > 0 ? rates.map((r) => (r / total) * target) : rates.map(() => target / n);

  for (let iter = 0; iter < 6; iter += 1) {
    let excess = 0;
    let open = 0;
    for (let i = 0; i < n; i += 1) {
      if (p[i] > 1) {
        excess += p[i] - 1;
        p[i] = 1;
      } else open += 1;
    }
    if (excess <= 1e-9 || open === 0) break;
    for (let i = 0; i < n; i += 1) {
      if (p[i] < 1) p[i] = Math.min(1, p[i] + excess / open);
    }
  }
  return p.map((x) => Math.max(0, Math.min(1, x)));
}

/**
 * Прогноз дохода за текущий месяц.
 *
 * Логика:
 * 1. Собираем историю по прошлым месяцам (с даты, когда начали вести учёт):
 *    для каждого дня недели — вероятность смены и средняя зарплата за смену.
 * 2. Если прошлых месяцев нет — используем прошедшие дни текущего месяца.
 * 3. Для каждого оставшегося дня текущего месяца без отметки:
 *    ожидание = вероятность смены (по дню недели) × средняя зарплата за смену.
 * 4. Прогноз = уже заработанное + ожидание по оставшимся дням.
 */
export function computeForecast(
  days: DaysMap,
  today: Date = new Date(),
  schedule: ScheduleSettings = DEFAULT_SCHEDULE,
): Forecast {
  const todayK = toDateKey(today);
  const currentMonthKey = toMonthKey(today);
  const weekly = getWeeklyShiftStats(days, today);
  const { year, month } = parseMonthKey(currentMonthKey);
  const totalDays = daysInMonth(year, month);

  const entryKeys = Object.keys(days)
    .filter((k) => days[k] && (days[k].status === 'work' || days[k].status === 'off'))
    .sort();

  const trackingStart = entryKeys.length > 0 ? entryKeys[0] : todayK;

  // --- Текущий месяц: уже отмеченные дни ---
  let earned = 0;
  let currentWork = 0;
  let currentRevenue = 0;
  let currentPay = 0;

  for (const key of entryKeys) {
    if (!key.startsWith(`${currentMonthKey}-`)) continue;
    const entry = days[key];
    if (entry.status === 'work') {
      const pay = calcDayPay(entry);
      earned += pay;
      currentWork += 1;
      currentRevenue += Math.max(0, entry.revenue || 0);
      currentPay += pay;
    }
  }

  // --- Прошлые месяцы ---
  const pastMonthKeys = new Set<string>();
  for (const key of entryKeys) {
    const mk = key.slice(0, 7);
    if (mk < currentMonthKey) pastMonthKeys.add(mk);
  }

  const pastObs: Observation[] = [];
  for (const mk of [...pastMonthKeys].sort()) {
    const { year: y, month: m } = parseMonthKey(mk);
    const dim = daysInMonth(y, m);
    const monthStartKey = `${mk}-01`;
    const startKey = trackingStart > monthStartKey ? trackingStart : monthStartKey;

    for (let d = 1; d <= dim; d += 1) {
      const key = `${mk}-${padDay(d)}`;
      if (key < startKey) continue;
      const weekday = getWeekdayIndexFromKey(key);
      const entry = days[key];
      const worked = entry?.status === 'work';
      pastObs.push({
        weekday,
        worked,
        pay: worked ? calcDayPay(entry) : 0,
        revenue: worked ? Math.max(0, entry.revenue || 0) : 0,
      });
    }
  }

  // --- Текущий месяц: дни до сегодняшнего включительно (для графика и фолбэка) ---
  const currentObs: Observation[] = [];
  const currentStartDay = trackingStart.startsWith(`${currentMonthKey}-`)
    ? Number(trackingStart.slice(8, 10))
    : 1;

  for (let d = currentStartDay; d <= today.getDate(); d += 1) {
    const key = `${currentMonthKey}-${padDay(d)}`;
    const weekday = getWeekdayIndexFromKey(key);
    const entry = days[key];
    const worked = entry?.status === 'work';
    currentObs.push({
      weekday,
      worked,
      pay: worked ? calcDayPay(entry) : 0,
      revenue: worked ? Math.max(0, entry.revenue || 0) : 0,
    });
  }

  const pastWorked = pastObs.filter((o) => o.worked);
  const currentWorked = currentObs.filter((o) => o.worked);
  const historyShifts = pastWorked.length;
  const hasHistory = historyShifts > 0;
  const hasCurrent = currentWorked.length > 0;

  const method: Forecast['method'] = hasHistory ? 'history' : hasCurrent ? 'current' : 'none';
  const train = hasHistory ? pastObs : hasCurrent ? currentObs : [];
  const trainWorked = train.filter((o) => o.worked);

  const overallWorkRate = train.length > 0 ? Math.min(1, trainWorked.length / train.length) : 0;
  const trainPay = trainWorked.reduce((s, o) => s + o.pay, 0);
  const overallAvgPay = trainWorked.length > 0 ? trainPay / trainWorked.length : FIXED_PER_SHIFT;

  const buckets = Array.from({ length: 7 }, () => ({
    possible: 0,
    worked: 0,
    pay: 0,
    revenue: 0,
  }));

  for (const o of train) {
    const b = buckets[o.weekday];
    b.possible += 1;
    if (o.worked) {
      b.worked += 1;
      b.pay += o.pay;
      b.revenue += o.revenue;
    }
  }

  const manual = schedule.shiftsPerWeek !== null && schedule.workdays.length > 0;
  const allowedWeekdays = manual
    ? [...new Set(schedule.workdays)].filter((w) => w >= 0 && w <= 6).sort((a, b) => a - b)
    : [0, 1, 2, 3, 4, 5, 6];
  const hasSchedule = schedule.shiftsPerWeek !== null && allowedWeekdays.length > 0;
  const targetPerWeek = hasSchedule ? Math.min(allowedWeekdays.length, schedule.shiftsPerWeek!) : 0;
  const baseRate = hasSchedule ? targetPerWeek / allowedWeekdays.length : overallWorkRate;

  const rawRates = buckets.map((b, w) =>
    hasSchedule && !allowedWeekdays.includes(w)
      ? 0
      : b.possible > 0
        ? Math.min(1, b.worked / b.possible)
        : baseRate,
  );

  // При ручном графике подгоняем вероятности под выбранное число смен в неделю
  const workRateByWeekday = hasSchedule
    ? scaleRatesToTarget(allowedWeekdays.map((w) => rawRates[w]), targetPerWeek).reduce<number[]>(
        (acc, p, i) => {
          acc[allowedWeekdays[i]] = p;
          return acc;
        },
        Array(7).fill(0),
      )
    : rawRates;

  const avgPayByWeekday = buckets.map((b) =>
    b.worked > 0 ? b.pay / b.worked : overallAvgPay,
  );

  // --- Средние по дням недели по всем данным (для графика) ---
  const allWorked = [...pastWorked, ...currentWorked];
  const weekdayStats: WeekdayStat[] = Array.from({ length: 7 }, (_, weekday) => {
    const list = allWorked.filter((o) => o.weekday === weekday);
    const shifts = list.length;
    const revenue = list.reduce((s, o) => s + o.revenue, 0);
    const pay = list.reduce((s, o) => s + o.pay, 0);
    return {
      weekday,
      avgRevenue: shifts > 0 ? revenue / shifts : 0,
      avgPay: shifts > 0 ? pay / shifts : 0,
      shifts,
      workRate: workRateByWeekday[weekday],
      possibleDays: buckets[weekday].possible,
    };
  });

  let bestWeekday: number | null = null;
  let bestScore = -1;
  for (const s of weekdayStats) {
    if (s.shifts === 0) continue;
    const score = s.avgRevenue > 0 ? s.avgRevenue : s.avgPay;
    if (score > bestScore) {
      bestScore = score;
      bestWeekday = s.weekday;
    }
  }

  // --- Прогноз по оставшимся дням текущего месяца ---
  let remainingForecast = 0;
  let expectedShiftsRemaining = 0;
  let remainingDays = 0;

  if (method !== 'none') {
    for (let d = today.getDate() + 1; d <= totalDays; d += 1) {
      const key = `${currentMonthKey}-${padDay(d)}`;
      if (days[key]) continue; // день уже отмечен — он учтён в earned или это выходной
      const weekday = getWeekdayIndexFromKey(key);
      const p = workRateByWeekday[weekday];
      remainingDays += 1;
      expectedShiftsRemaining += p;
      remainingForecast += p * avgPayByWeekday[weekday];
    }
  }

  const total = earned + remainingForecast;

  const totalShifts = allWorked.length;
  const totalPayAll = allWorked.reduce((s, o) => s + o.pay, 0);
  const totalRevenue = allWorked.reduce((s, o) => s + o.revenue, 0);
  const avgPayPerShift = totalShifts > 0 ? totalPayAll / totalShifts : 0;
  const avgRevenuePerShift = totalShifts > 0 ? totalRevenue / totalShifts : 0;

  let confidence: Forecast['confidence'] = 'low';
  if (method === 'history') {
    if (pastMonthKeys.size >= 2 && historyShifts >= 8) confidence = 'high';
    else if (historyShifts >= 3) confidence = 'medium';
  } else if (method === 'current') {
    confidence = currentWork >= 3 ? 'medium' : 'low';
  }

  let explanation: string;
  if (method === 'history') {
    const monthWord = plural(pastMonthKeys.size, [
      'прошлому месяцу',
      'прошлым месяцам',
      'прошлым месяцам',
    ]);
    const shiftWord = plural(historyShifts, ['смене', 'сменам', 'сменам']);
    explanation = `Прогноз построен по ${pastMonthKeys.size} ${monthWord} и ${historyShifts} ${shiftWord}: учитываем среднюю выручку и частоту выходов по дням недели.`;
  } else if (method === 'current') {
    explanation = `Пока используем данные этого месяца (${currentWork} ${plural(currentWork, ['смена', 'смены', 'смен'])}). Отмечай смены — и прогноз станет точнее.`;
  } else {
    explanation = 'Отметь первую смену в календаре — и здесь появится прогноз дохода до конца месяца.';
  }

  const expectedPerWeek = workRateByWeekday.reduce((a, b) => a + b, 0);

  return {
    monthKey: currentMonthKey,
    earned,
    remainingForecast,
    total,
    remainingDays,
    expectedShiftsRemaining,
    avgPayPerShift,
    avgRevenuePerShift,
    workRate: expectedPerWeek / 7,
    shiftsPerWeek: hasSchedule ? targetPerWeek : weekly.average,
    shiftsPerWeekSource: hasSchedule ? 'manual' : weekly.weeks > 0 ? 'history' : 'none',
    shiftsPerWeekMin: weekly.min,
    shiftsPerWeekMax: weekly.max,
    workdays: allowedWeekdays,
    historyMonths: pastMonthKeys.size,
    historyShifts,
    totalShifts,
    totalRevenue,
    hasHistory,
    hasAnyData: entryKeys.length > 0,
    method,
    confidence,
    weekdayStats,
    bestWeekday,
    explanation,
  };
}
