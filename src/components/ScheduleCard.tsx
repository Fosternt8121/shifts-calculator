import { CalendarClock } from 'lucide-react';
import { getPresetWorkdays } from '../logic/analytics';
import { WEEKDAYS_SHORT } from '../logic/dates';
import { haptic } from '../hooks/useHaptic';
import type { ManualShiftsPerWeek, ScheduleSettings } from '../types';

interface ScheduleCardProps {
  schedule: ScheduleSettings;
  onChange: (
    patch: Partial<ScheduleSettings> | ((prev: ScheduleSettings) => Partial<ScheduleSettings>),
  ) => void;
}

const OPTIONS: Array<{ value: ManualShiftsPerWeek | null; label: string }> = [
  { value: null, label: 'Авто' },
  { value: 2, label: '2 дня' },
  { value: 3, label: '3 дня' },
  { value: 4, label: '4 дня' },
];

export function ScheduleCard({ schedule, onChange }: ScheduleCardProps) {
  const manual = schedule.shiftsPerWeek !== null;

  const pickCount = (value: ManualShiftsPerWeek | null) => {
    haptic(8);
    if (value === null) {
      onChange({ shiftsPerWeek: null });
      return;
    }
    onChange({ shiftsPerWeek: value, workdays: getPresetWorkdays(value) });
  };

  const toggleDay = (weekday: number) => {
    onChange((prev) => {
      const has = prev.workdays.includes(weekday);
      const next = has
        ? prev.workdays.filter((d) => d !== weekday)
        : [...prev.workdays, weekday].sort((a, b) => a - b);
      // График: от 2 до 4 смен в неделю
      if (next.length < 2 || next.length > 4) return {};
      haptic(6);
      return { shiftsPerWeek: next.length as ManualShiftsPerWeek, workdays: next };
    });
  };

  return (
    <section className="card schedule-card" data-snow-collider aria-label="График смен">
      <div className="section-head">
        <div className="section-head__title">
          <span className="section-head__icon" aria-hidden="true">
            <CalendarClock size={18} />
          </span>
          <div>
            <h3>График смен</h3>
            <p>сколько смен в неделю</p>
          </div>
        </div>
      </div>

      <div className="schedule-card__options" role="group" aria-label="Смен в неделю">
        {OPTIONS.map((opt) => (
          <button
            key={opt.label}
            type="button"
            className={`schedule-opt${schedule.shiftsPerWeek === opt.value ? ' is-active' : ''}`}
            aria-pressed={schedule.shiftsPerWeek === opt.value}
            onClick={() => pickCount(opt.value)}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {manual ? (
        <>
          <div className="schedule-card__days" role="group" aria-label="Рабочие дни недели">
            {WEEKDAYS_SHORT.map((label, w) => {
              const active = schedule.workdays.includes(w);
              return (
                <button
                  key={label}
                  type="button"
                  className={`schedule-day${active ? ' is-active' : ''}${w >= 5 ? ' is-weekend' : ''}`}
                  aria-pressed={active}
                  onClick={() => toggleDay(w)}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <p className="schedule-card__hint">
            По умолчанию — {schedule.shiftsPerWeek} дня перед выходными (Сб–Вс). Нажимай на дни,
            чтобы поменять график: прогноз пересчитается под него.
          </p>
        </>
      ) : (
        <p className="schedule-card__hint">
          Считаем фактическое среднее число смен по твоим отмеченным неделям — без привязки к 7
          дням. Или задай график вручную.
        </p>
      )}
    </section>
  );
}
