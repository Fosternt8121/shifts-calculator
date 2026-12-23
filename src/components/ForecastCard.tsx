import { Sparkles, TrendingUp } from 'lucide-react';
import type { Forecast } from '../logic/analytics';
import {
  MONTHS_ACC,
  formatDecimal,
  formatMoney,
  parseMonthKey,
  plural,
  pluralShifts,
} from '../logic/dates';
import { AnimatedNumber } from './AnimatedNumber';

interface ForecastCardProps {
  forecast: Forecast;
}

const CONFIDENCE_LABEL: Record<Forecast['confidence'], string> = {
  low: 'мало данных',
  medium: 'средняя точность',
  high: 'высокая точность',
};

export function ForecastCard({ forecast }: ForecastCardProps) {
  const { month } = parseMonthKey(forecast.monthKey);
  const monthAcc = MONTHS_ACC[month];
  const isMonthOver = forecast.remainingDays === 0 && forecast.method !== 'none';
  const progress =
    forecast.total > 0 ? Math.min(100, Math.round((forecast.earned / forecast.total) * 100)) : 0;
  const hasData = forecast.method !== 'none';

  return (
    <section className="card forecast-card" data-snow-collider aria-label="Прогноз дохода">
      <div className="forecast-card__glow" aria-hidden="true" />

      <div className="section-head">
        <div className="section-head__title">
          <span className="section-head__icon section-head__icon--accent" aria-hidden="true">
            <Sparkles size={18} />
          </span>
          <div>
            <h3>{isMonthOver ? 'Итог месяца' : `Прогноз на ${monthAcc}`}</h3>
            <p>
              {isMonthOver
                ? 'месяц завершён — считаем факт'
                : 'предполагаемый доход к концу месяца'}
            </p>
          </div>
        </div>
        {hasData && (
          <span className={`confidence confidence--${forecast.confidence}`}>
            {CONFIDENCE_LABEL[forecast.confidence]}
          </span>
        )}
      </div>

      {!hasData ? (
        <div className="forecast-empty">
          <div className="forecast-empty__icon" aria-hidden="true">
            <TrendingUp size={26} />
          </div>
          <b>Пока нет данных для прогноза</b>
          <p>
            Отметь первый рабочий день в календаре — и я посчитаю, сколько примерно выйдет к концу
            месяца, опираясь на твои смены и выручку.
          </p>
          <ol className="forecast-empty__steps">
            <li>Отметь рабочий день</li>
            <li>Укажи выручку за день</li>
            <li>Смотри прогноз и аналитику</li>
          </ol>
        </div>
      ) : (
        <>
          <div className="forecast-card__amount">
            <AnimatedNumber value={forecast.total} className="forecast-card__amount-num" />
            <span className="forecast-card__rub">₽</span>
          </div>
          <div className="forecast-card__caption">
            {isMonthOver
              ? `итог за ${monthAcc}`
              : `${formatDecimal(forecast.expectedShiftsRemaining, 1)} ${plural(
                  Math.round(forecast.expectedShiftsRemaining * 10) / 10,
                  ['смена', 'смены', 'смен'],
                )} ещё впереди`}
          </div>

          <div
            className="forecast-progress"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Доля уже заработанного от прогноза"
          >
            <span className="forecast-progress__bar" style={{ width: `${progress}%` }} />
            <span
              className="forecast-progress__spark"
              style={{ left: `${Math.min(97, Math.max(3, progress))}%` }}
            />
          </div>

          <div className="forecast-card__split">
            <div className="forecast-split">
              <span className="forecast-split__label">Уже заработано</span>
              <b className="forecast-split__value">{formatMoney(forecast.earned)}</b>
            </div>
            <div className="forecast-split">
              <span className="forecast-split__label">
                {isMonthOver ? 'Смен за месяц' : 'Осталось заработать'}
              </span>
              <b className="forecast-split__value forecast-split__value--accent">
                {isMonthOver
                  ? pluralShifts(forecast.totalShifts)
                  : `≈ ${formatMoney(forecast.remainingForecast)}`}
              </b>
            </div>
          </div>

          <p className="forecast-card__note">{forecast.explanation}</p>

          <div className="forecast-card__pills">
            <span className="pill">
              средняя смена ≈ {formatMoney(forecast.avgPayPerShift)}
            </span>
            <span className="pill">
              смена примерно в {Math.round(forecast.workRate * 100)}% дней
            </span>
          </div>
        </>
      )}
    </section>
  );
}
