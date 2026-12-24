import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BriefcaseBusiness, Moon, Repeat, Sparkles, X } from 'lucide-react';
import type { DayEntry, DayStatus } from '../types';
import { REVENUE_PERCENT, calcDayBreakdown } from '../logic/salary';
import { PRAISE_REVENUE_THRESHOLD, PRAISE_STRONG_THRESHOLD } from '../logic/praise';
import { formatDayTitle, formatMoney, formatNumber } from '../logic/dates';
import { AnimatedNumber } from './AnimatedNumber';
import { haptic } from '../hooks/useHaptic';

interface DayModalProps {
  dateKey: string;
  entry?: DayEntry;
  onClose: () => void;
  onSetStatus: (dateKey: string, status: DayStatus) => void;
  onSetRevenue: (dateKey: string, revenue: number) => void;
  onSetSubstitution: (dateKey: string, isSubstitution: boolean) => void;
  onClear: (dateKey: string) => void;
  /** Вызывается при «Готово» для рабочего дня с выручкой больше порога */
  onCelebrate: (strong: boolean) => void;
}

const CLOSE_MS = 260;

export function DayModal({
  dateKey,
  entry,
  onClose,
  onSetStatus,
  onSetRevenue,
  onSetSubstitution,
  onClear,
  onCelebrate,
}: DayModalProps) {
  const [closing, setClosing] = useState(false);
  const [revenueText, setRevenueText] = useState(() =>
    entry?.revenue ? formatNumber(entry.revenue) : '',
  );
  const closingRef = useRef(false);
  const closeTimer = useRef(0);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  const onCelebrateRef = useRef(onCelebrate);
  onCloseRef.current = onClose;
  onCelebrateRef.current = onCelebrate;

  const status = entry?.status;
  const revenue = status === 'work' ? Math.max(0, entry?.revenue || 0) : 0;
  const breakdown = calcDayBreakdown(entry);

  useEffect(() => {
    closingRef.current = false;
    setClosing(false);
    window.clearTimeout(closeTimer.current);
  }, [dateKey]);

  // Стабильная ссылка: эффект блокировки скролла не должен перезапускаться
  // при смене closing и отменять таймер закрытия.
  const requestClose = useCallback((celebrate = false, strong = false) => {
    if (closingRef.current) return;
    closingRef.current = true;
    if (celebrate) onCelebrateRef.current(!!strong);
    setClosing(true);
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => onCloseRef.current(), CLOSE_MS);
  }, []);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus({ preventScroll: true });
    }, 80);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', onKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(focusTimer);
      window.clearTimeout(closeTimer.current);
      window.removeEventListener('keydown', onKey);
    };
  }, [requestClose]);

  const toggleStatus = (next: DayStatus) => {
    haptic(10);
    if (status === next) {
      onClear(dateKey);
      setRevenueText('');
    } else {
      onSetStatus(dateKey, next);
    }
  };

  const handleRevenueInput = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 9);
    const num = digits ? parseInt(digits, 10) : 0;
    setRevenueText(digits ? formatNumber(num) : '');
    onSetRevenue(dateKey, num);
  };

  const addRevenue = (delta: number) => {
    if (status !== 'work') return;
    const next = revenue + delta;
    setRevenueText(formatNumber(next));
    onSetRevenue(dateKey, next);
    haptic(6);
  };

  const clearRevenue = () => {
    setRevenueText('');
    onSetRevenue(dateKey, 0);
    haptic(6);
  };

  const handleDone = () => {
    const celebrate = status === 'work' && revenue > PRAISE_REVENUE_THRESHOLD;
    const strong = celebrate && revenue > PRAISE_STRONG_THRESHOLD;
    requestClose(celebrate, strong);
  };

  return createPortal(
    <div className={`modal-root${closing ? ' is-closing' : ''}`}>
      <div className="modal-backdrop" onClick={() => requestClose()} aria-hidden="true" />

      <div
        ref={sheetRef}
        className="daymodal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="daymodal-title"
        data-snow-collider
      >
        <div className="daymodal__handle" aria-hidden="true" />

        <div className="daymodal__head">
          <div>
            <div className="daymodal__eyebrow">Смена {dateKey}</div>
            <h2 className="daymodal__title" id="daymodal-title">
              {formatDayTitle(dateKey)}
            </h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={() => requestClose()}
            ref={closeBtnRef}
            aria-label="Закрыть"
          >
            <X size={18} />
          </button>
        </div>

        <div className="daymodal__modes">
          <button
            type="button"
            className={`mode-card mode-card--work${status === 'work' ? ' is-active' : ''}`}
            onClick={() => toggleStatus('work')}
          >
            <span className="mode-card__icon" aria-hidden="true">
              <BriefcaseBusiness size={20} />
            </span>
            <span className="mode-card__text">
              <span className="mode-card__title">Рабочий день</span>
              <span className="mode-card__sub">Фикс + процент с выручки</span>
            </span>
            <span className="toggle" aria-hidden="true">
              <span className="toggle__thumb" />
            </span>
          </button>

          <button
            type="button"
            className={`mode-card mode-card--off${status === 'off' ? ' is-active' : ''}`}
            onClick={() => toggleStatus('off')}
          >
            <span className="mode-card__icon" aria-hidden="true">
              <Moon size={20} />
            </span>
            <span className="mode-card__text">
              <span className="mode-card__title">Выходной</span>
              <span className="mode-card__sub">Отдых без дохода</span>
            </span>
            <span className="toggle" aria-hidden="true">
              <span className="toggle__thumb" />
            </span>
          </button>

          {status === 'work' && (
            <button
              type="button"
              className={`mode-card mode-card--sub${entry?.isSubstitution ? ' is-active' : ''}`}
              onClick={() => onSetSubstitution(dateKey, !entry?.isSubstitution)}
            >
              <span className="mode-card__icon" aria-hidden="true">
                <Repeat size={20} />
              </span>
              <span className="mode-card__text">
                <span className="mode-card__title">Подмена</span>
                <span className="mode-card__sub">фикс +200 ₽</span>
              </span>
              <span className="toggle" aria-hidden="true">
                <span className="toggle__thumb" />
              </span>
            </button>
          )}
        </div>

        <div
          className={`revenue-box${status === 'work' ? ' is-open' : ''}`}
          aria-hidden={status !== 'work'}
        >
          <div className="revenue-box__inner">
            <label className="revenue-box__label" htmlFor="revenue-input">
              Выручка за день
            </label>
            <div className={`revenue-input${revenue > 0 ? ' has-clear' : ''}`}>
              <input
                id="revenue-input"
                className="revenue-input__field"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder="0"
                value={revenueText}
                disabled={status !== 'work'}
                onChange={(e) => handleRevenueInput(e.target.value)}
              />
              <span className="revenue-input__rub" aria-hidden="true">
                ₽
              </span>
              {revenue > 0 && (
                <button
                  type="button"
                  className="revenue-input__clear"
                  onClick={clearRevenue}
                  aria-label="Очистить выручку"
                >
                  <X size={14} />
                </button>
              )}
            </div>
            <div className="revenue-chips">
              {[500, 1000, 2000].map((v) => (
                <button
                  key={v}
                  type="button"
                  className="chip-btn"
                  disabled={status !== 'work'}
                  onClick={() => addRevenue(v)}
                >
                  +{formatNumber(v)} ₽
                </button>
              ))}
            </div>
          </div>
        </div>

        <div
          className={`day-total${status === 'work' ? ' is-work' : status === 'off' ? ' is-off' : ''}`}
        >
          {status === 'work' ? (
            <>
              <div className="day-total__row">
                <span>Фикс за смену</span>
                <b>{formatMoney(breakdown.fixed)}</b>
              </div>
              <div className="day-total__row">
                <span>
                  {REVENUE_PERCENT}% с выручки
                  {revenue > 0 ? ` (${formatMoney(revenue)})` : ''}
                </span>
                <b>
                  + <AnimatedNumber value={breakdown.percent} duration={420} /> ₽
                </b>
              </div>
              <div className="day-total__row day-total__row--total">
                <span>Итого за день</span>
                <b>
                  <AnimatedNumber value={breakdown.total} duration={480} /> ₽
                </b>
              </div>
            </>
          ) : status === 'off' ? (
            <div className="day-total__rest">
              <span className="day-total__rest-icon" aria-hidden="true">
                <Moon size={18} />
              </span>
              <div>
                <b>Выходной</b>
                <small>Сегодня отдыхаем — дохода за день нет</small>
              </div>
            </div>
          ) : (
            <div className="day-total__empty">
              <Sparkles size={18} />
              <span>Выбери тип дня, чтобы посчитать доход</span>
            </div>
          )}
        </div>

        <button type="button" className="primary-btn" onClick={handleDone}>
          Готово
        </button>
      </div>
    </div>,
    document.body,
  );
}
