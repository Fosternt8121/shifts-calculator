import { ChevronLeft, ChevronRight, Snowflake, Sparkles } from 'lucide-react';
import type { Forecast, MonthStats } from '../logic/analytics';
import {
  formatDayShort,
  formatMoney,
  formatMonthNominative,
  formatNumber,
  plural,
  pluralShifts,
} from '../logic/dates';
import { AnimatedNumber } from './AnimatedNumber';
import { haptic } from '../hooks/useHaptic';

interface SummaryCardProps {
  monthKey: string;
  stats: MonthStats;
  isCurrentMonth: boolean;
  forecast: Forecast;
  onPrev: () => void;
  onNext: () => void;
}

export function SummaryCard({
  monthKey,
  stats,
  isCurrentMonth,
  forecast,
  onPrev,
  onNext,
}: SummaryCardProps) {
  const { month, year } = formatMonthNominative(monthKey);

  const progress =
    isCurrentMonth && forecast.total > 0
      ? Math.min(100, Math.round((stats.totalPay / forecast.total) * 100))
      : 0;

  const hasMarked = stats.markedDays > 0;

  return (
    <section className="card summary-card" data-snow-collider aria-label="Сводка за месяц">
      <div className="summary-card__decor" aria-hidden="true">
        <Snowflake className="summary-card__decor-flake" size={190} strokeWidth={0.7} />
        <span className="summary-card__decor-blob summary-card__decor-blob--1" />
        <span className="summary-card__decor-blob summary-card__decor-blob--2" />
      </div>

      <div className="summary-card__head">
        <div>
          <div className="summary-card__eyebrow">
            {isCurrentMonth ? 'Текущий месяц' : 'Выбранный месяц'}
          </div>
          <div className="month-nav">
            <button
              type="button"
              className="month-nav__btn"
              onClick={() => {
                haptic(6);
                onPrev();
              }}
              aria-label="Предыдущий месяц"
            >
              <ChevronLeft size={20} />
            </button>
            <h2 className="month-nav__title">
              {month} <span>{year}</span>
            </h2>
            <button
              type="button"
              className="month-nav__btn"
              onClick={() => {
                haptic(6);
                onNext();
              }}
              aria-label="Следующий месяц"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
      </div>

      <div className="summary-card__label">Доход за месяц</div>
      <div className="summary-card__amount">
        <AnimatedNumber value={stats.totalPay} className="summary-card__amount-num" />
        <span className="summary-card__rub">₽</span>
      </div>

      <div className="summary-card__meta">
        <span className="summary-card__meta-item">
          <b>{pluralShifts(stats.workDays)}</b>
        </span>
        <span className="summary-card__meta-dot" aria-hidden="true" />
        <span className="summary-card__meta-item">
          выручка <b>{formatMoney(stats.totalRevenue)}</b>
        </span>
        {stats.offDays > 0 && (
          <>
            <span className="summary-card__meta-dot" aria-hidden="true" />
            <span className="summary-card__meta-item">
              <b>{stats.offDays}</b> {plural(stats.offDays, ['выходной', 'выходных', 'выходных'])}
            </span>
          </>
        )}
      </div>

      {isCurrentMonth && forecast.total > 0 && (
        <div className="summary-card__progress">
          <div className="summary-card__progress-head">
            <span>Прогресс к прогнозу</span>
            <b>{progress}%</b>
          </div>
          <div
            className="summary-progress"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Прогресс к прогнозу"
          >
            <span className="summary-progress__bar" style={{ width: `${progress}%` }} />
          </div>
          <div className="summary-card__progress-foot">
            <span>
              <Sparkles size={13} /> прогноз до конца месяца — {formatMoney(forecast.total)}
            </span>
          </div>
        </div>
      )}

      {!isCurrentMonth && (
        <div className="summary-card__note">
          {stats.bestDay ? (
            <>
              <Sparkles size={14} />
              <span>
                Лучший день — {formatDayShort(stats.bestDay.key)}:{' '}
                <b>{formatMoney(stats.bestDay.pay)}</b>
              </span>
            </>
          ) : (
            <span>В этом месяце пока нет отмеченных смен</span>
          )}
        </div>
      )}

      {isCurrentMonth && forecast.method === 'none' && (
        <div className="summary-card__note">
          <Sparkles size={14} />
          <span>Отметь первый рабочий день — и здесь появится прогноз до конца месяца</span>
        </div>
      )}

      <div className="summary-card__tiles">
        <div className="summary-tile">
          <span className="summary-tile__label">Фикс за смены</span>
          <span className="summary-tile__value">{formatMoney(stats.fixedTotal)}</span>
        </div>
        <div className="summary-tile">
          <span className="summary-tile__label">5% с выручки</span>
          <span className="summary-tile__value">{formatMoney(stats.percentTotal)}</span>
        </div>
        <div className="summary-tile">
          <span className="summary-tile__label">Средняя смена</span>
          <span className="summary-tile__value">
            {hasMarked && stats.workDays > 0 ? `${formatNumber(stats.avgPayPerShift)} ₽` : '—'}
          </span>
        </div>
      </div>
    </section>
  );
}
