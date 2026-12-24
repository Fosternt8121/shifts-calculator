import { CalendarDays, ChartNoAxesColumn, Trophy } from 'lucide-react';
import { haptic } from '../hooks/useHaptic';

interface BottomNavProps {
  active: 'calendar' | 'analytics' | 'best';
  onCalendar: () => void;
  onAnalytics: () => void;
  onBest: () => void;
}

export function BottomNav({ active, onCalendar, onAnalytics, onBest }: BottomNavProps) {
  return (
    <nav className="bottom-nav" aria-label="Разделы приложения" data-snow-collider>
      <button
        type="button"
        className={`bottom-nav__btn${active === 'calendar' ? ' is-active' : ''}`}
        onClick={() => {
          haptic(6);
          onCalendar();
        }}
        aria-current={active === 'calendar' ? 'page' : undefined}
      >
        <CalendarDays size={18} />
        <span>Календарь</span>
      </button>
      <button
        type="button"
        className={`bottom-nav__btn${active === 'analytics' ? ' is-active' : ''}`}
        onClick={() => {
          haptic(6);
          onAnalytics();
        }}
        aria-current={active === 'analytics' ? 'page' : undefined}
      >
        <ChartNoAxesColumn size={18} />
        <span>Аналитика</span>
      </button>
      <button
        type="button"
        className={`bottom-nav__btn${active === 'best' ? ' is-active' : ''}`}
        onClick={() => {
          haptic(6);
          onBest();
        }}
        aria-current={active === 'best' ? 'page' : undefined}
      >
        <Trophy size={18} />
        <span>Лучшая смена</span>
      </button>
    </nav>
  );
}
