import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const SHOWCASE_EVENTS = [
  {
    id: 'showcase-1',
    category: 'LIVE CONCERT',
    name: 'NEON PULSE',
    gradient: 'from-violet-900 via-purple-800 to-fuchsia-950',
    imageUrl:
      'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'showcase-2',
    category: 'GARBA NIGHT',
    name: 'RANGTAALI',
    badge: 'UP NEXT',
    gradient: 'from-amber-900 via-rose-900 to-purple-950',
    imageUrl:
      'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'showcase-3',
    category: 'COLLEGE FEST',
    name: 'EUPHORIA',
    gradient: 'from-fuchsia-900 via-purple-900 to-indigo-950',
    imageUrl:
      'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'showcase-4',
    category: 'WORKSHOP',
    name: 'CREATOR LAB',
    gradient: 'from-purple-900 via-slate-900 to-indigo-950',
    imageUrl:
      'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'showcase-5',
    category: 'SPORTS',
    name: 'CAMPUS CUP',
    gradient: 'from-indigo-900 via-violet-950 to-slate-950',
    imageUrl:
      'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=900&q=80',
  },
];

function getCircularOffset(index, activeIndex, total) {
  let diff = index - activeIndex;
  const half = Math.floor(total / 2);
  if (diff > half) diff -= total;
  if (diff < -half) diff += total;
  return diff;
}

export function ConcaveEventCarousel({ events = [], onSelectEvent }) {
  const items =
    events.length >= 3
      ? events.slice(0, 7).map((evt, idx) => ({
          ...evt,
          badge: idx === 0 ? 'UP NEXT' : undefined,
        }))
      : SHOWCASE_EVENTS;

  const [activeIndex, setActiveIndex] = useState(() => (items.length >= 2 ? 1 : 0));
  const [userPaused, setUserPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
  const reducedMotion = useReducedMotion();
  const touchStartX = useRef(null);

  const total = items.length;
  const effectivePaused = userPaused || hoverPaused || reducedMotion;

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  useEffect(() => {
    if (effectivePaused || total <= 1) return undefined;
    const id = window.setInterval(goNext, 4500);
    return () => window.clearInterval(id);
  }, [effectivePaused, total, goNext]);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 40) {
      if (delta < 0) goNext();
      else goPrev();
    }
  };

  return (
    <div
      className="relative w-full select-none"
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured campus events"
    >
      {/* Concave 3D stage: inner-wall perspective */}
      <div
        className="relative mx-auto h-[280px] sm:h-[320px] w-full max-w-6xl overflow-hidden flex items-center justify-center"
        style={{ perspective: '1150px' }}
      >
        <div
          className="relative h-full w-full flex items-center justify-center"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {items.map((item, index) => {
            const offset = getCircularOffset(index, activeIndex, total);
            const absOffset = Math.abs(offset);
            const isVisible = absOffset <= 2;

            // Concave inward geometry: left cards rotateY(+), right cards rotateY(-),
            // center card faces viewer directly and scales largest.
            const angleDeg = -offset * 22;
            const translateX = offset * 255;
            const translateZ = (1 - Math.cos((offset * 22 * Math.PI) / 180)) * 220;
            const scale = offset === 0 ? 1.06 : Math.max(0.76, 1 - absOffset * 0.12);
            const opacity = !isVisible ? 0 : offset === 0 ? 1 : Math.max(0.35, 1 - absOffset * 0.3);
            const zIndex = 30 - absOffset * 5;

            return (
              <button
                key={item.id}
                type="button"
                aria-label={`${item.category} ${item.name}`}
                aria-hidden={!isVisible}
                tabIndex={isVisible ? 0 : -1}
                onClick={() => {
                  if (offset !== 0) {
                    setActiveIndex(index);
                  } else if (onSelectEvent) {
                    onSelectEvent(item);
                  }
                }}
                style={{
                  transform: `translate3d(${translateX}px, 0px, ${translateZ}px) rotateY(${angleDeg}deg) scale(${scale})`,
                  opacity,
                  zIndex,
                  transition: reducedMotion
                    ? 'opacity 150ms ease'
                    : 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms ease',
                  pointerEvents: isVisible ? 'auto' : 'none',
                }}
                className={`group absolute w-[260px] sm:w-[300px] h-[195px] sm:h-[225px] rounded-2xl overflow-hidden border text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-spark-lime ${
                  offset === 0
                    ? 'border-spark-purple/70 shadow-2xl shadow-spark-purple/30'
                    : 'border-spark-border/60 shadow-xl'
                }`}
              >
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${
                    item.gradient || 'from-spark-deep-purple via-spark-card to-spark-bg'
                  }`}
                />
                {item.imageUrl && (
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-spark-bg/95 via-spark-bg/35 to-black/20" />

                {(item.badge || offset === 0) && (
                  <span className="absolute top-3 right-3 rounded-md bg-spark-lime px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-spark-bg">
                    {item.badge || 'UP NEXT'}
                  </span>
                )}

                <div className="relative z-10 flex h-full flex-col justify-end p-5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-spark-muted">
                    {item.category}
                  </p>
                  <h3 className="mt-1 font-display text-xl sm:text-2xl font-bold uppercase tracking-tight text-spark-text line-clamp-1">
                    {item.name}
                  </h3>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Controls matching Figma bottom bar */}
      <div className="mt-3 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous event"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-spark-border bg-spark-card/70 text-spark-muted hover:border-spark-lime hover:text-spark-lime transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-spark-lime"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2" role="tablist" aria-label="Carousel slides">
          {items.map((item, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Show ${item.name}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-1.5 rounded-full transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-spark-lime ${
                  active ? 'w-6 bg-spark-lime' : 'w-1.5 bg-spark-muted/40 hover:bg-spark-muted'
                }`}
              />
            );
          })}
        </div>

        <button
          type="button"
          onClick={goNext}
          aria-label="Next event"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-spark-border bg-spark-card/70 text-spark-muted hover:border-spark-lime hover:text-spark-lime transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-spark-lime"
        >
          <ChevronRight className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => setUserPaused((p) => !p)}
          aria-label={userPaused ? 'Resume carousel auto-rotation' : 'Pause carousel auto-rotation'}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-spark-border bg-spark-card/70 text-spark-muted hover:border-spark-lime hover:text-spark-lime transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-spark-lime"
        >
          {userPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
        </button>
      </div>
    </div>
  );
}
