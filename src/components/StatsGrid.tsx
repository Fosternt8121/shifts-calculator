import { Banknote, CalendarRange, Flame, Wallet } from 'lucide-react';
import type { Forecast } from '../logic/analytics';
import {
  WEEKDAYS_SHORT,
  capitalize,
  formatDecimal,
  formatMoney,
  plural,
} from '../logic/dates';

interface StatsGridProps {
  forecast: Forecast;
}

export function StatsGrid({ forecast }: StatsGridProps) {
  const hasShifts = forecast.totalShifts > 0;
  const best = forecast.bestWeekday;
  const bestStat = best !== null ? forecast.weekdayStats[best] : null;

  return (
    <div className="stats-grid">
      <div className="stat-card" data-snow-collider>
        <span className="stat-card__icon stat-card__icon--violet" aria-hidden="true">
          <Wallet size={18} />
        </span>
        <span className="stat-card__label">Средний доход за смену</span>
        <b className="stat-card__value">{hasShifts ? formatMoney(forecast.avgPayPerShift) : '—'}</b>
        <small>{hasShifts ? 'фикс + 5% с выручки' : 'пока нет смен'}</small>
      </div>

      <div className="stat-card" data-snow-collider>
        <span className="stat-card__icon stat-card__icon--pink" aria-hidden="true">
          <Banknote size={18} />
        </span>
        <span className="stat-card__label">Средняя выручка за смену</span>
        <b className="stat-card__value">
          {hasShifts ? formatMoney(forecast.avgRevenuePerShift) : '—'}
        </b>
        <small>{hasShifts ? 'до вычета 5%' : 'пока нет смен'}</small>
      </div>

      <div className="stat-card" data-snow-collider>
        <span className="stat-card__icon stat-card__icon--sky" aria-hidden="true">
          <CalendarRange size={18} />
        </span>
        <span className="stat-card__label">Смен в неделю</span>
        <b className="stat-card__value">
          {forecast.shiftsPerWeek > 0 ? formatDecimal(forecast.shiftsPerWeek, 1) : '—'}
        </b>
        <small>
          {forecast.shiftsPerWeekSource === 'manual'
            ? `по графику · ${forecast.workdays.map((w) => WEEKDAYS_SHORT[w]).join(', ')}`
            : forecast.shiftsPerWeekSource === 'history'
              ? forecast.shiftsPerWeekMin < forecast.shiftsPerWeekMax
                ? `по истории · ${forecast.shiftsPerWeekMin}–${forecast.shiftsPerWeekMax} ${plural(
                    forecast.shiftsPerWeekMax,
                    ['смена', 'смены', 'смен'],
                  )}`
                : 'в среднем за неделю'
              : 'появится после смен'}
        </small>
      </div>

      <div className="stat-card" data-snow-collider>
        <span className="stat-card__icon stat-card__icon--peach" aria-hidden="true">
          <Flame size={18} />
        </span>
        <span className="stat-card__label">Лучший день недели</span>
        <b className="stat-card__value">
          {best !== null ? WEEKDAYS_SHORT[best] : '—'}
        </b>
        <small>
          {best !== null && bestStat && bestStat.shifts > 0
            ? `${capitalize(WEEKDAYS_SHORT[best])} · в среднем ${formatMoney(
                bestStat.avgRevenue > 0 ? bestStat.avgRevenue : bestStat.avgPay,
              )}`
            : 'нужны данные за пару смен'}
        </small>
      </div>
    </div>
  );
}
