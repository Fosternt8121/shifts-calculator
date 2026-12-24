import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, Gift, Heart, Shuffle, Sparkles, X } from 'lucide-react';
import { LOVE_CARDS, shuffledLoveCards, type LoveCard } from '../logic/loveCards';
import { haptic } from '../hooks/useHaptic';

interface LoveParcelModalProps {
  onClose: () => void;
}

const CLOSE_MS = 280;

const BURST_ITEMS = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  x: 50 + Math.sin(i * 2.399) * (12 + (i % 5) * 7),
  y: 42 + Math.cos(i * 1.7) * (8 + (i % 4) * 6),
  dx: Math.cos(i * 1.13) * (90 + (i % 7) * 34),
  dy: -90 - ((i * 37) % 190),
  rot: ((i * 53) % 120) - 60,
  delay: (i % 6) * 0.04,
  size: 14 + (i % 4) * 5,
  icon: ['💖', '✨', '💕', '🌟', '🩷', '💫'][i % 6],
}));

const FLOATERS = Array.from({ length: 10 }, (_, i) => ({
  id: i,
  left: (i * 37 + 7) % 100,
  delay: (i * 0.47) % 5,
  duration: 5.5 + (i % 5) * 0.9,
  size: 12 + (i % 4) * 5,
  icon: ['💗', '✨', '💕', '🩷', '🌟'][i % 5],
}));

export function LoveParcelModal({ onClose }: LoveParcelModalProps) {
  const [phase, setPhase] = useState<'sealed' | 'open'>('sealed');
  const [cards, setCards] = useState<LoveCard[]>(() => [...LOVE_CARDS]);
  const [index, setIndex] = useState(0);
  const [cardKey, setCardKey] = useState(0);
  const [closing, setClosing] = useState(false);
  const closingRef = useRef(false);
  const closeTimer = useRef(0);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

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

  const openParcel = useCallback(() => {
    haptic(12);
    haptic(40);
    haptic(18);
    setPhase('open');
  }, []);

  const step = useCallback(
    (delta: number) => {
      const next = index + delta;
      if (next < 0 || next >= cards.length) return;
      haptic(8);
      setIndex(next);
      setCardKey((k) => k + 1);
    },
    [index, cards.length],
  );

  const shuffle = useCallback(() => {
    haptic(14);
    setCards(shuffledLoveCards());
    setIndex(0);
    setCardKey((k) => k + 1);
  }, []);

  const restart = useCallback(() => {
    haptic(10);
    setCards([...LOVE_CARDS]);
    setIndex(0);
    setCardKey((k) => k + 1);
  }, []);

  useEffect(() => {
    if (phase !== 'open') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        step(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        step(-1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, step]);

  const card = cards[index];
  const isLast = index === cards.length - 1;
  const progress = useMemo(() => cards.length, [cards.length]);

  return createPortal(
    <div className={`love-overlay${closing ? ' is-closing' : ''}`}>
      <div className="love-overlay__bg" onClick={requestClose} aria-hidden="true" />

      <div className="love-floaters" aria-hidden="true">
        {FLOATERS.map((f) => (
          <span
            key={f.id}
            style={{
              left: `${f.left}%`,
              fontSize: `${f.size}px`,
              animationDelay: `${f.delay}s`,
              animationDuration: `${f.duration}s`,
            }}
          >
            {f.icon}
          </span>
        ))}
      </div>

      {phase === 'sealed' ? (
        <div className="love-parcel" role="dialog" aria-modal="true" aria-label="Посхалка для тебя">
          <div className="love-parcel__halo" aria-hidden="true" />
          <p className="love-parcel__eyebrow">маленькая посхалка</p>
          <h2 className="love-parcel__title">для самой любимой 💌</h2>

          <button
            type="button"
            className="love-gift"
            onClick={openParcel}
            aria-label="Открыть посхалку"
          >
            <span className="love-gift__box" aria-hidden="true">
              <span className="love-gift__lid" />
              <span className="love-gift__ribbon love-gift__ribbon--v" />
              <span className="love-gift__ribbon love-gift__ribbon--h" />
              <span className="love-gift__seal">
                <Heart size={22} fill="currentColor" />
              </span>
            </span>
            <span className="love-gift__spark love-gift__spark--1" aria-hidden="true">
              ✨
            </span>
            <span className="love-gift__spark love-gift__spark--2" aria-hidden="true">
              💖
            </span>
            <span className="love-gift__spark love-gift__spark--3" aria-hidden="true">
              🌟
            </span>
          </button>

          <p className="love-parcel__hint">нажми на сердечко, чтобы открыть</p>

          <button
            type="button"
            className="love-overlay__close love-overlay__close--intro"
            onClick={requestClose}
            aria-label="Закрыть"
          >
            <X size={18} />
          </button>
        </div>
      ) : (
        <div className="love-deck" role="dialog" aria-modal="true" aria-label="Карточки посхалки">
          <div className="love-burst" aria-hidden="true">
            {BURST_ITEMS.map((b) => (
              <span
                key={b.id}
                style={
                  {
                    left: `${b.x}%`,
                    top: `${b.y}%`,
                    fontSize: `${b.size}px`,
                    animationDelay: `${b.delay}s`,
                    '--bx': `${b.dx}px`,
                    '--by': `${b.dy}px`,
                    '--br': `${b.rot}deg`,
                  } as CSSProperties
                }
              >
                {b.icon}
              </span>
            ))}
          </div>

          <div className="love-deck__head">
            <div className="love-deck__heading">
              <span className="love-deck__icon" aria-hidden="true">
                <Gift size={18} />
              </span>
              <div>
                <h2>Посхалка для тебя</h2>
                <p>
                  карточка {index + 1} из {progress} · листай вперёд 💗
                </p>
              </div>
            </div>
            <button
              type="button"
              className="love-overlay__close"
              onClick={requestClose}
              aria-label="Закрыть"
            >
              <X size={18} />
            </button>
          </div>

          <div className="love-deck__stage" onClick={() => step(1)}>
            <div className="love-card love-card--back2" aria-hidden="true" />
            <div className="love-card love-card--back1" aria-hidden="true" />
            <article
              key={`${index}-${cardKey}`}
              className={`love-card love-card--${card.palette}`}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter') step(1);
              }}
              aria-label={card.title}
            >
              <span className="love-card__glow" aria-hidden="true" />
              <span className="love-card__corner love-card__corner--tl" aria-hidden="true">
                💖
              </span>
              <span className="love-card__corner love-card__corner--br" aria-hidden="true">
                ✨
              </span>

              <span className="love-card__tag">{card.tag}</span>
              <span className="love-card__emoji" aria-hidden="true">
                {card.emoji}
              </span>
              <h3 className="love-card__title">{card.title}</h3>
              <p className="love-card__text">{card.text}</p>
              <div className="love-card__footer">
                <Heart size={14} fill="currentColor" />
                <span>для тебя, любимая</span>
                <Heart size={14} fill="currentColor" />
              </div>
            </article>
          </div>

          <div className="love-deck__progress" aria-hidden="true">
            <span
              className="love-deck__progress-fill"
              style={{ width: `${((index + 1) / progress) * 100}%` }}
            />
          </div>

          <div className="love-deck__controls">
            <button
              type="button"
              className="love-ctrl"
              onClick={() => step(-1)}
              disabled={index === 0}
              aria-label="Предыдущая карточка"
            >
              <ArrowLeft size={17} />
              <span>Назад</span>
            </button>

            <button type="button" className="love-ctrl love-ctrl--shuffle" onClick={shuffle}>
              <Shuffle size={16} />
              <span>Перемешать</span>
            </button>

            {isLast ? (
              <button type="button" className="love-ctrl love-ctrl--next" onClick={restart}>
                <Sparkles size={17} />
                <span>Сначала</span>
              </button>
            ) : (
              <button type="button" className="love-ctrl love-ctrl--next" onClick={() => step(1)}>
                <span>Дальше</span>
                <ArrowRight size={17} />
              </button>
            )}
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
}
