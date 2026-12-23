import { ChartColumn } from 'lucide-react';
import type { Forecast } from '../logic/analytics';
import {
  WEEKDAYS_FULL,
  WEEKDAYS_SHORT,
  capitalize,
  formatCompactMoney,
  formatMoney,
  pluralShifts,
} from '../logic/dates';

interface WeekdayChartProps {
  forecast: Forecast;
}

export function WeekdayChart({ forecast }: WeekdayChartProps) {
  const stats = forecast.weekdayStats;
  const maxRevenue = Math.max(...stats.map((s) => s.avgRevenue), 0);
  const hasData = stats.some((s) => s.shifts > 0);

  return (
    <section className="card chart-card" data-snow-collider aria-label="Средняя выручка по дням недели">
      <div className="section-head">
        <div className="section-head__title">
          <span className="section-head__icon" aria-hidden="true">
            <ChartColumn size={18} />
          </span>
          <div>
            <h3>Выручка по дням недели</h3>
            <p>Средняя за смену по твоей истории</p>
          </div>
        </div>
        {forecast.bestWeekday !== null && hasData && (
          <span className="badge-soft">
            лучший — {WEEKDAYS_SHORT[forecast.bestWeekday]}
          </span>
        )}
      </div>

      {!hasData ? (
        <div className="chart-empty">
          <div className="chart-empty__icon" aria-hidden="true">
            <ChartColumn size={24} />
          </div>
          <p>
            Отметь рабочие дни с выручкой — и график покажет, в какие дни недели выручка обычно
            больше.
          </p>
        </div>
      ) : (
        <>
          <div className="weekday-chart" role="img" aria-label="Средняя выручка по дням недели">
            {stats.map((s, i) => {
              const height =
                maxRevenue > 0 && s.avgRevenue > 0
                  ? Math.max(9, Math.round((s.avgRevenue / maxRevenue) * 100))
                  : 0;
              const title =
                s.shifts > 0
                  ? `${capitalize(WEEKDAYS_FULL[i])}: в среднем ${formatMoney(
                      s.avgRevenue,
                    )} за смену · ${pluralShifts(s.shifts)}`
                  : `${capitalize(WEEKDAYS_FULL[i])}: пока нет данных`;

              return (
                <div className="weekday-col" key={s.weekday} title={title}>
                  <span className={`weekday-col__value${s.avgRevenue > 0 ? '' : ' is-empty'}`}>
                    {s.avgRevenue > 0 ? formatCompactMoney(s.avgRevenue) : '—'}
                  </span>
                  <div className="weekday-col__track">
                    {height > 0 && (
                      <div
                        className={`weekday-col__bar${i >= 5 ? ' is-weekend' : ''}`}
                        style={{ height: `${height}%`, animationDelay: `${i * 70}ms` }}
                      />
                    )}
                  </div>
                  <span className={`weekday-col__label${i >= 5 ? ' is-weekend' : ''}`}>
                    {WEEKDAYS_SHORT[i]}
                  </span>
                </div>
              );
            })}
          </div>
          <p className="chart-card__foot">
            {forecast.bestWeekday !== null ? (
              <>
                Больше всего в среднем выходит по{' '}
                <b>{WEEKDAYS_FULL[forecast.bestWeekday]}</b>. Высота столбика — средняя выручка за
                смену в этот день недели.
              </>
            ) : (
              'Высота столбика — средняя выручка за смену в этот день недели.'
            )}
          </p>
        </>
      )}
    </section>
  );
}
