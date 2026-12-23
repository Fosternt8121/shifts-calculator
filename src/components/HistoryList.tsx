import { ChevronRight, History } from 'lucide-react';
import type { MonthSummary } from '../logic/analytics';
import {
  formatCompactMoney,
  formatMoney,
  formatMonthNominative,
  pluralShifts,
} from '../logic/dates';
import { haptic } from '../hooks/useHaptic';

interface HistoryListProps {
  summaries: MonthSummary[];
  activeMonth: string;
  currentMonth: string;
  onPick: (monthKey: string) => void;
}

export function HistoryList({ summaries, activeMonth, currentMonth, onPick }: HistoryListProps) {
  const maxPay = Math.max(...summaries.map((s) => s.stats.totalPay), 0);

  return (
    <section className="card history-card" data-snow-collider aria-label="История месяцев">
      <div className="section-head">
        <div className="section-head__title">
          <span className="section-head__icon" aria-hidden="true">
            <History size={18} />
          </span>
          <div>
            <h3>История месяцев</h3>
            <p>Нажми на месяц, чтобы открыть календарь</p>
          </div>
        </div>
      </div>

      {summaries.length === 0 ? (
        <div className="history-empty">
          Здесь появятся месяцы, в которых ты отметишь смены. История помогает точнее считать
          прогноз.
        </div>
      ) : (
        <div className="history-list">
          {summaries.map(({ monthKey, stats }) => {
            const { month, year } = formatMonthNominative(monthKey);
            const isCurrent = monthKey === currentMonth;
            const isActive = monthKey === activeMonth;
            const width = maxPay > 0 ? Math.max(4, Math.round((stats.totalPay / maxPay) * 100)) : 0;

            return (
              <button
                key={monthKey}
                type="button"
                className={`history-row${isActive ? ' is-active' : ''}`}
                onClick={() => {
                  haptic(6);
                  onPick(monthKey);
                }}
              >
                <span className="history-row__top">
                  <span className="history-row__month">
                    {month} <span className="history-row__year">{year}</span>
                    {isCurrent && <em className="history-row__now">сейчас</em>}
                  </span>
                  <span className="history-row__pay">{formatMoney(stats.totalPay)}</span>
                </span>
                <span className="history-row__meta">
                  {pluralShifts(stats.workDays)} · выручка {formatCompactMoney(stats.totalRevenue)} ₽
                  {stats.offDays > 0 ? ` · ${stats.offDays} вых.` : ''}
                </span>
                <span className="history-row__bar" aria-hidden="true">
                  <i style={{ width: `${width}%` }} />
                </span>
                <span className="history-row__chev" aria-hidden="true">
                  <ChevronRight size={16} />
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
