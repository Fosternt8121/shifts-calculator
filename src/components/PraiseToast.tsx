import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Sparkles, X } from 'lucide-react';
import { haptic } from '../hooks/useHaptic';
import { PRAISE_STRONG_THRESHOLD } from '../logic/praise';
import { formatNumber } from '../logic/dates';

export interface PraiseMessage {
  id: number;
  text: string;
  /** true — сильное поздравление (выручка больше 30000 ₽ за смену) */
  strong?: boolean;
}

interface PraiseToastProps {
  praise: PraiseMessage | null;
  onDone: () => void;
}

const VISIBLE_MS = 4200;

export function PraiseToast({ praise, onDone }: PraiseToastProps) {
  useEffect(() => {
    if (!praise) return;
    haptic(14);
    const timer = window.setTimeout(onDone, VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [praise, onDone]);

  if (!praise) return null;

  return createPortal(
    <div className="praise-layer" aria-live="polite" role="status">
      <div
        key={praise.id}
        className="praise"
        onClick={onDone}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') onDone();
        }}
        aria-label="Поздравление"
      >
        <span className="praise__glow" aria-hidden="true" />
        <span className="praise__sparks" aria-hidden="true">
          <i>✨</i>
          <i>💖</i>
          <i>🌟</i>
          <i>💫</i>
        </span>

        <span className="praise__badge" aria-hidden="true">
          <Sparkles size={18} />
        </span>

        <div className="praise__body">
          <b className="praise__text">{praise.text}</b>
          <small className="praise__sub">
            {praise.strong
              ? `выручка больше ${formatNumber(PRAISE_STRONG_THRESHOLD)} ₽ за смену — ты невероятная!`
              : 'за такую классную смену 💗'}
          </small>
        </div>

        <span className="praise__heart" aria-hidden="true">
          💖
        </span>

        <button
          type="button"
          className="praise__close"
          onClick={(e) => {
            e.stopPropagation();
            onDone();
          }}
          aria-label="Скрыть поздравление"
        >
          <X size={14} />
        </button>
      </div>
    </div>,
    document.body,
  );
}
