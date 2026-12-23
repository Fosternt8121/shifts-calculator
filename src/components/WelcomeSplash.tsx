import { useCallback, useEffect, useRef, useState } from 'react';

interface WelcomeSplashProps {
  onDone: () => void;
}

const HOLD_MS = 2500;
const LEAVE_MS = 560;

export function WelcomeSplash({ onDone }: WelcomeSplashProps) {
  const [leaving, setLeaving] = useState(false);
  const doneRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setLeaving(true);
    window.setTimeout(() => onDoneRef.current(), LEAVE_MS);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(finish, HOLD_MS);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') finish();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [finish]);

  return (
    <div
      className={`splash${leaving ? ' splash--leave' : ''}`}
      onClick={finish}
      role="button"
      tabIndex={0}
      aria-label="Открыть приложение"
    >
      <div className="splash__bg" aria-hidden="true">
        <span className="splash__orb splash__orb--1" />
        <span className="splash__orb splash__orb--2" />
        <span className="splash__orb splash__orb--3" />
        <span className="splash__vignette" />
      </div>

      <div className="splash__content">
        <div className="splash__greeting" data-snow-collider>
          <span className="splash__word" style={{ animationDelay: '0.12s' }}>
            Привет,
          </span>
          <span className="splash__word splash__word--accent" style={{ animationDelay: '0.4s' }}>
            любимая
          </span>
          <span
            className="splash__heart"
            style={{ animationDelay: '0.72s' }}
            aria-hidden="true"
          >
            <span className="splash__heart-inner">❤️</span>
          </span>
        </div>

        <p className="splash__sub" style={{ animationDelay: '0.95s' }}>
          твой калькулятор смен
        </p>

        <span className="splash__hint" style={{ animationDelay: '1.75s' }}>
          нажми, чтобы продолжить
        </span>
      </div>

      <div className="splash__progress" aria-hidden="true">
        <span />
      </div>
    </div>
  );
}
