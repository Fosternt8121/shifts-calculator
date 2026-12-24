import type { MouseEvent } from 'react';
import { CalendarDays } from 'lucide-react';
import type { DaysMap } from '../types';
import {
  WEEKDAYS_SHORT,
  formatCompactMoney,
  formatDayTitle,
  formatMoney,
  getMonthMatrix,
} from '../logic/dates';
import { calcDayPay } from '../logic/salary';
import { haptic } from '../hooks/useHaptic';

interface CalendarProps {
  monthKey: string;
  days: DaysMap;
  today: Date;
  onSelect: (dateKey: string) => void;
}

function spawnRipple(e: MouseEvent<HTMLButtonElement>) {
  const btn = e.currentTarget;
  const rect = btn.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height) * 2;
  const hasPoint = e.clientX !== 0 || e.clientY !== 0;
  const x = hasPoint ? e.clientX - rect.left : rect.width / 2;
  const y = hasPoint ? e.clientY - rect.top : rect.height / 2;

  const ripple = document.createElement('span');
  ripple.className = 'ripple';
  ripple.style.width = `${size}px`;
  ripple.style.height = `${size}px`;
  ripple.style.left = `${x - size / 2}px`;
  ripple.style.top = `${y - size / 2}px`;
  btn.appendChild(ripple);
  ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
  window.setTimeout(() => ripple.remove(), 900);
}

export function Calendar({ monthKey, days, today, onSelect }: CalendarProps) {
  const cells = getMonthMatrix(monthKey, today);

  return (
    <section className="card calendar-card" data-snow-collider aria-label="Календарь смен">
      <div className="section-head">
        <div className="section-head__title">
          <span className="section-head__icon" aria-hidden="true">
            <CalendarDays size={18} />
          </span>
          <div>
            <h3>Календарь</h3>
            <p>Нажми на день, чтобы отметить смену</p>
          </div>
        </div>
        <div className="legend" aria-hidden="true">
          <span className="legend__item">
            <i className="legend__dot legend__dot--work" /> рабочий
          </span>
          <span className="legend__item">
            <i className="legend__dot legend__dot--off" /> выходной
          </span>
        </div>
      </div>

      <div className="calendar-grid calendar-grid--head" aria-hidden="true">
        {WEEKDAYS_SHORT.map((day, i) => (
          <span key={day} className={i >= 5 ? 'is-weekend' : ''}>
            {day}
          </span>
        ))}
      </div>

      <div className="calendar-grid calendar-grid--days" key={monthKey}>
        {cells.map((cell, idx) => {
          const entry = cell.inMonth ? days[cell.key] : undefined;
          const isWork = entry?.status === 'work';
          const isOff = entry?.status === 'off';
          const pay = isWork ? calcDayPay(entry) : 0;

          const classes = ['day'];
          if (!cell.inMonth) classes.push('is-out');
          if (cell.isToday) classes.push('is-today');
          if (cell.isWeekend) classes.push('is-weekend');
          if (cell.isFuture) classes.push('is-future');
          if (isWork) classes.push('is-work');
          if (isOff) classes.push('is-off');

          let label = formatDayTitle(cell.key);
          if (isWork) label += `, рабочий день, ${formatMoney(pay)}`;
          else if (isOff) label += ', выходной';
          else label += ', не отмечен';

          const title = isWork
            ? `Рабочий день · ${formatMoney(pay)}`
            : isOff
              ? 'Выходной'
              : 'Нажми, чтобы отметить день';

          return (
            <button
              key={cell.key}
              type="button"
              className={classes.join(' ')}
              disabled={!cell.inMonth}
              onClick={(e) => {
                spawnRipple(e);
                haptic(8);
                onSelect(cell.key);
              }}
              aria-label={label}
              title={title}
              style={{ animationDelay: `${Math.min(idx, 41) * 12}ms` }}
            >
              <span className="day__num">{cell.day}</span>

              {isWork ? (
                <span className="day__badge day__badge--work">{formatCompactMoney(pay)}</span>
              ) : isOff ? (
                <span className="day__badge day__badge--off">отдых</span>
              ) : cell.isToday ? (
                <span className="day__today-dot" aria-hidden="true" />
              ) : null}
            </button>
          );
        })}
      </div>

      <p className="calendar-card__hint">
        <span className="calendar-card__hint-dot" aria-hidden="true" />
        Рабочий день: 700 ₽ (900 ₽ при подмене) + 5% с выручки · Выходной: 0 ₽
      </p>
    </section>
  );
}
