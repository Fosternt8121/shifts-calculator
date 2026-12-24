import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Heart } from 'lucide-react';
import { SnowCanvas } from './components/SnowCanvas';
import { WelcomeSplash } from './components/WelcomeSplash';
import { Header } from './components/Header';
import { SummaryCard } from './components/SummaryCard';
import { Calendar } from './components/Calendar';
import { DayModal } from './components/DayModal';
import { ForecastCard } from './components/ForecastCard';
import { WeekdayChart } from './components/WeekdayChart';
import { StatsGrid } from './components/StatsGrid';
import { ScheduleCard } from './components/ScheduleCard';
import { HistoryList } from './components/HistoryList';
import { BottomNav } from './components/BottomNav';
import { PraiseToast, type PraiseMessage } from './components/PraiseToast';
import { LoveParcelModal } from './components/LoveParcelModal';
import { BestShiftModal, type BestShiftDay } from './components/BestShiftModal';
import { useShiftsStore } from './store/useShiftsStore';
import {
  computeForecast,
  getMonthStats,
  getMonthSummaries,
} from './logic/analytics';
import { calcDayPay } from './logic/salary';
import { toMonthKey } from './logic/dates';
import { prefersReducedMotion } from './hooks/useHaptic';
import { nextPraise, nextStrongPraise } from './logic/praise';

type Section = 'calendar' | 'analytics';

/**
 * Заставка показывается один раз за сессию вкладки: PWA (autoUpdate) перезагружает
 * страницу при обновлении service worker, и без этого флага приветствие проигрывается дважды.
 * Флаг вычисляется один раз при загрузке модуля — так на него не влияет StrictMode.
 */
const SPLASH_SEEN_KEY = 'shifts-calc-splash-seen';

function shouldShowSplashOnBoot(): boolean {
  try {
    if (sessionStorage.getItem(SPLASH_SEEN_KEY) === '1') return false;
    sessionStorage.setItem(SPLASH_SEEN_KEY, '1');
  } catch {
    // ignore
  }
  return true;
}

const SHOW_SPLASH_ON_BOOT = shouldShowSplashOnBoot();

export default function App() {
  const days = useShiftsStore((s) => s.days);
  const theme = useShiftsStore((s) => s.theme);
  const schedule = useShiftsStore((s) => s.schedule);
  const setSchedule = useShiftsStore((s) => s.setSchedule);
  const setStatus = useShiftsStore((s) => s.setStatus);
  const setRevenue = useShiftsStore((s) => s.setRevenue);
  const setSubstitution = useShiftsStore((s) => s.setSubstitution);
  const clearDay = useShiftsStore((s) => s.clearDay);
  const toggleTheme = useShiftsStore((s) => s.toggleTheme);

  const [showSplash, setShowSplash] = useState(SHOW_SPLASH_ON_BOOT);
  const [today] = useState(() => new Date());
  const currentMonth = useMemo(() => toMonthKey(today), [today]);

  const [monthKey, setMonthKey] = useState(currentMonth);
  const [openDay, setOpenDay] = useState<string | null>(null);
  const [praise, setPraise] = useState<PraiseMessage | null>(null);
  const [loveParcelOpen, setLoveParcelOpen] = useState(false);
  const [bestShiftOpen, setBestShiftOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<Section>('calendar');
  const sectionLockUntil = useRef(0);

  const showPraise = useCallback((strong: boolean) => {
    setPraise({
      id: Date.now() + Math.random(),
      text: strong ? nextStrongPraise() : nextPraise(),
      strong,
    });
  }, []);
  const clearPraise = useCallback(() => setPraise(null), []);

  // Тема: синхронизируем data-theme и meta theme-color
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#140d26' : '#7c3aed');
    }
  }, [theme]);

  // Активная секция для мобильной навигации
  useEffect(() => {
    const calendarEl = document.getElementById('calendar');
    const analyticsEl = document.getElementById('analytics');
    if (!calendarEl || !analyticsEl) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (Date.now() < sectionLockUntil.current) return;
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible) return;
        setActiveSection(visible.target.id === 'analytics' ? 'analytics' : 'calendar');
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: 0 },
    );

    observer.observe(calendarEl);
    observer.observe(analyticsEl);
    return () => observer.disconnect();
  }, []);

  const scrollToSection = useCallback((section: Section) => {
    setActiveSection(section);
    sectionLockUntil.current = Date.now() + 900;
    const el = document.getElementById(section === 'calendar' ? 'calendar' : 'analytics');
    el?.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    });
  }, []);

  const pickMonth = useCallback((mk: string) => {
    setMonthKey(mk);
    window.setTimeout(() => {
      document
        .getElementById('calendar')
        ?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    }, 60);
  }, []);

  const stats = useMemo(() => getMonthStats(days, monthKey), [days, monthKey]);
  const forecast = useMemo(() => computeForecast(days, today, schedule), [days, today, schedule]);
  const summaries = useMemo(() => getMonthSummaries(days), [days]);

  // Лучшая смена месяца: рабочий день с максимальным итогом за день
  const bestDay = useMemo<BestShiftDay | null>(() => {
    const prefix = monthKey + '-';
    let best: BestShiftDay | null = null;
    let bestTotal = -1;
    for (const [key, entry] of Object.entries(days)) {
      if (!key.startsWith(prefix) || entry.status !== 'work') continue;
      const total = calcDayPay(entry);
      if (total > bestTotal) {
        bestTotal = total;
        best = { dateKey: key, entry };
      }
    }
    return best;
  }, [days, monthKey]);

  const shiftMonth = (delta: number) => {
    const [y, m] = monthKey.split('-').map(Number);
    const date = new Date(y, m - 1 + delta, 1);
    setMonthKey(toMonthKey(date));
  };

  const isCurrentMonth = monthKey === currentMonth;
  const entry = openDay ? days[openDay] : undefined;

  return (
    <>
      <div className="app-bg" aria-hidden="true" />
      <SnowCanvas theme={theme} />

      {showSplash && <WelcomeSplash onDone={() => setShowSplash(false)} />}

      <div className="app">
        <Header
          theme={theme}
          onToggleTheme={toggleTheme}
          onToday={() => setMonthKey(currentMonth)}
          showToday={!isCurrentMonth}
          onOpenLoveParcel={() => setLoveParcelOpen(true)}
        />

        <main className="layout">
          <div className="layout__main">
            <SummaryCard
              monthKey={monthKey}
              stats={stats}
              isCurrentMonth={isCurrentMonth}
              forecast={forecast}
              onPrev={() => shiftMonth(-1)}
              onNext={() => shiftMonth(1)}
            />
            <div id="calendar" className="layout__anchor">
              <Calendar
                monthKey={monthKey}
                days={days}
                today={today}
                onSelect={setOpenDay}
              />
            </div>
          </div>

          <div id="analytics" className="layout__side">
            <ForecastCard forecast={forecast} />
            <WeekdayChart forecast={forecast} />
            <ScheduleCard schedule={schedule} onChange={setSchedule} />
            <StatsGrid forecast={forecast} />
            <HistoryList
              summaries={summaries}
              activeMonth={monthKey}
              currentMonth={currentMonth}
              onPick={pickMonth}
            />
          </div>
        </main>

        <footer className="footer">
          <span className="footer__heart" aria-hidden="true">
            <Heart size={13} fill="currentColor" />
          </span>
          Сделано с любовью · 700 ₽ за смену + 5% с выручки
        </footer>

        <BottomNav
          active={activeSection}
          onCalendar={() => scrollToSection('calendar')}
          onAnalytics={() => scrollToSection('analytics')}
          onBest={() => setBestShiftOpen(true)}
        />
      </div>

      {openDay && (
        <DayModal
          key={openDay}
          dateKey={openDay}
          entry={entry}
          onClose={() => setOpenDay(null)}
          onSetStatus={setStatus}
          onSetRevenue={setRevenue}
          onSetSubstitution={setSubstitution}
          onClear={clearDay}
          onCelebrate={showPraise}
        />
      )}

      {loveParcelOpen && <LoveParcelModal onClose={() => setLoveParcelOpen(false)} />}

      {bestShiftOpen && (
        <BestShiftModal day={bestDay} onClose={() => setBestShiftOpen(false)} />
      )}

      <PraiseToast praise={praise} onDone={clearPraise} />
    </>
  );
}
