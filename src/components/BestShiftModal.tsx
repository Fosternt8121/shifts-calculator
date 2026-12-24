import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import type { DayEntry } from '../types';
import { calcDayBreakdown, REVENUE_PERCENT } from '../logic/salary';
import { nextPraise } from '../logic/praise';
import { formatDayTitle, formatMoney, formatNumber } from '../logic/dates';

export interface BestShiftDay {
  dateKey: string;
  entry: DayEntry;
}

interface BestShiftModalProps {
  day: BestShiftDay | null;
  onClose: () => void;
}

const CLOSE_MS = 280;

export function BestShiftModal({ day, onClose }: BestShiftModalProps) {
  const [closing, setClosing] = useState(false);
  const closingRef = useRef(false);
  const closeTimer = useRef(0);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const [praise] = useState(() => nextPraise());

  const requestClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => onCloseRef.current(), CLOSE_MS);
  }, []);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', onKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(closeTimer.current);
      window.removeEventListener('keydown', onKey);
    };
  }, [requestClose]);

  const breakdown = day ? calcDayBreakdown(day.entry) : null;

  return createPortal(
    <div className={`bestshift${closing ? ' is-closing' : ''}`}>
      <div className="bestshift__bg" onClick={requestClose} aria-hidden="true" />

      <div className="bestshift-card" role="dialog" aria-modal="true" aria-label="Лучшая смена месяца">
        <button
          type="button"
          className="bestshift__close"
          onClick={requestClose}
          aria-label="Закрыть"
        >
          <X size={18} />
        </button>

        <p className="bestshift__eyebrow">раз в месяц · только после нажатия</p>
        <h2 className="bestshift__title">Лучшая смена месяца</h2>

        {day && breakdown ? (
          <>
            <div className="bestshift__date">{formatDayTitle(day.dateKey)}</div>

            <div className="bestshift__rows">
              <div className="bestshift__row">
                <span>Фикс за смену</span>
                <b>{formatMoney(breakdown.fixed)}</b>
              </div>
              <div className="bestshift__row">
                <span>
                  {formatNumber(breakdown.revenue)} ₽ выручки ({REVENUE_PERCENT}%)
                </span>
                <b>+ {formatNumber(breakdown.percent)} ₽</b>
              </div>
              <div className="bestshift__row bestshift__row--total">
                <span>Итого за день</span>
                <b>{formatMoney(breakdown.total)}</b>
              </div>
            </div>

            <div className="bestshift__total">{formatMoney(breakdown.total)}</div>

            <blockquote className="bestshift__praise">«{praise}»</blockquote>
            <p className="bestshift__motivation">Так держать, солнышко! 💗</p>
          </>
        ) : (
          <p className="bestshift__empty">В этом месяце пока нет рабочих смен</p>
        )}
      </div>
    </div>,
    document.body,
  );
}
