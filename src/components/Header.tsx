import { CalendarDays, Heart, Moon, Sun } from 'lucide-react';
import type { Theme } from '../types';
import { haptic } from '../hooks/useHaptic';

interface HeaderProps {
  theme: Theme;
  onToggleTheme: () => void;
  onToday: () => void;
  showToday: boolean;
  onOpenLoveParcel: () => void;
}

export function Header({ theme, onToggleTheme, onToday, showToday, onOpenLoveParcel }: HeaderProps) {
  return (
    <header className="topbar" data-snow-collider>
      <div className="topbar__inner">
        <div className="brand">
          <button
            type="button"
            className="brand__logo"
            onClick={() => {
              haptic(10);
              onOpenLoveParcel();
            }}
            aria-label="Открыть посхалку для тебя"
            title="Посхалка для тебя 💌"
          >
            <Heart size={20} strokeWidth={2.2} fill="currentColor" />
          </button>
          <div className="brand__text">
            <span className="brand__name">Смены</span>
            <span className="brand__tag">калькулятор дохода</span>
          </div>
        </div>

        <div className="topbar__actions">
          {showToday && (
            <button
              type="button"
              className="today-btn"
              onClick={() => {
                haptic(6);
                onToday();
              }}
            >
              <CalendarDays size={16} />
              <span>Сегодня</span>
            </button>
          )}

          <button
            type="button"
            className={`theme-switch${theme === 'dark' ? ' is-dark' : ''}`}
            onClick={() => {
              haptic(8);
              onToggleTheme();
            }}
            role="switch"
            aria-checked={theme === 'dark'}
            aria-label="Тёмная тема"
            title={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
          >
            <span className="theme-switch__thumb" aria-hidden="true" />
            <span className="theme-switch__icon theme-switch__icon--sun" aria-hidden="true">
              <Sun size={16} />
            </span>
            <span className="theme-switch__icon theme-switch__icon--moon" aria-hidden="true">
              <Moon size={15} />
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
