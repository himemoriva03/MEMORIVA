import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  BUBBLE_POP_ADVANCE_TARGET,
  BUBBLE_STAGE_DURATION_MS,
  generateLoveBubbles,
  type BubbleConfig,
} from '../../introRules';

interface PopBurst {
  id: number;
  x: number;
  y: number;
  hueVariant: BubbleConfig['hueVariant'];
}

interface LoveBubblesStageProps {
  onComplete: () => void;
}

const HUE_STYLES: Record<
  BubbleConfig['hueVariant'],
  { bg: string; border: string; heart: string; glow: string }
> = {
  rose: {
    bg: 'radial-gradient(circle at 30% 26%, rgba(255,255,255,0.92) 0%, rgba(244,200,210,0.62) 45%, rgba(163,43,70,0.28) 100%)',
    border: 'rgba(163, 43, 70, 0.34)',
    heart: '#8c2038',
    glow: 'rgba(163, 43, 70, 0.22)',
  },
  champagne: {
    bg: 'radial-gradient(circle at 30% 26%, rgba(255,255,255,0.95) 0%, rgba(247,231,208,0.68) 48%, rgba(201,155,112,0.26) 100%)',
    border: 'rgba(181, 134, 92, 0.38)',
    heart: '#7a2536',
    glow: 'rgba(201, 155, 112, 0.24)',
  },
  blush: {
    bg: 'radial-gradient(circle at 30% 26%, rgba(255,255,255,0.92) 0%, rgba(250,224,228,0.72) 48%, rgba(214,130,148,0.28) 100%)',
    border: 'rgba(196, 110, 130, 0.36)',
    heart: '#a12a46',
    glow: 'rgba(214, 130, 148, 0.24)',
  },
  wine: {
    bg: 'radial-gradient(circle at 30% 26%, rgba(255,248,244,0.88) 0%, rgba(220,165,178,0.58) 48%, rgba(90,18,34,0.34) 100%)',
    border: 'rgba(90, 18, 34, 0.38)',
    heart: '#5a1222',
    glow: 'rgba(90, 18, 34, 0.24)',
  },
};

function playSoftPopChime(popIndex: number): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const notes = [523.25, 587.33, 659.25, 783.99, 880.0];
    const freq = notes[popIndex % notes.length];

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.45, now + 0.09);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 260);
  } catch {
    // Audio playback is optional and silently skipped if unavailable
  }
}

export const LoveBubblesStage: React.FC<LoveBubblesStageProps> = ({ onComplete }) => {
  const [bubbles, setBubbles] = useState<BubbleConfig[]>(() => generateLoveBubbles(16));
  const [poppedCount, setPoppedCount] = useState(0);
  const [bursts, setBursts] = useState<PopBurst[]>([]);
  const nextIdRef = useRef(100);
  const poppedCountRef = useRef(0);
  const completedRef = useRef(false);
  const timersRef = useRef<Set<number>>(new Set());

  const scheduleTimeout = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current.delete(id);
      fn();
    }, ms);
    timersRef.current.add(id);
    return id;
  }, []);

  const finishStage = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete();
  }, [onComplete]);

  useEffect(() => {
    const autoAdvanceTimer = scheduleTimeout(finishStage, BUBBLE_STAGE_DURATION_MS + 4600);
    return () => {
      window.clearTimeout(autoAdvanceTimer);
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current.clear();
    };
  }, [finishStage, scheduleTimeout]);

  const handlePopBubble = useCallback(
    (bubble: BubbleConfig, event: React.MouseEvent<HTMLButtonElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const burstId = nextIdRef.current++;

      const nextPopCount = poppedCountRef.current + 1;
      poppedCountRef.current = nextPopCount;

      playSoftPopChime(nextPopCount - 1);

      setBursts((prev) => [...prev, { id: burstId, x: cx, y: cy, hueVariant: bubble.hueVariant }]);
      scheduleTimeout(() => {
        setBursts((prev) => prev.filter((b) => b.id !== burstId));
      }, 680);

      setBubbles((prev) => {
        const remaining = prev.filter((b) => b.id !== bubble.id);
        const replacementId = nextIdRef.current++;
        const replacement: BubbleConfig = {
          ...bubble,
          id: replacementId,
          xPercent: ((bubble.xPercent + 29) % 82) + 9,
          delayMs: 0,
        };
        return [...remaining, replacement];
      });

      setPoppedCount(nextPopCount);
      if (nextPopCount >= BUBBLE_POP_ADVANCE_TARGET) {
        scheduleTimeout(finishStage, 520);
      }
    },
    [finishStage, scheduleTimeout]
  );

  return (
    <motion.div
      className="fixed inset-0 flex flex-col items-center justify-center overflow-hidden select-none"
      style={{
        background:
          'radial-gradient(circle at 50% 34%, #fffaf5 0%, #f6ede4 52%, #eddcd3 100%)',
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.03 }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      data-testid="love-bubbles-stage"
    >
      {/* Soft warm atmospheric halos */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 20% 80%, rgba(163,43,70,0.09) 0%, transparent 45%), radial-gradient(circle at 82% 22%, rgba(201,155,112,0.12) 0%, transparent 42%)',
        }}
      />

      {/* Floating interactive love bubbles layer */}
      <div className="absolute inset-0 overflow-hidden" aria-label="Floating love bubbles">
        <AnimatePresence>
          {bubbles.map((bubble, index) => {
            const palette = HUE_STYLES[bubble.hueVariant];
            const isInitialVisible = index < 10 && bubble.id <= 16;
            const startBottom = isInitialVisible ? `${10 + ((index * 13) % 66)}%` : '-100px';
            return (
              <motion.div
                key={bubble.id}
                className="absolute"
                style={{
                  left: `${bubble.xPercent}%`,
                  bottom: startBottom,
                  width: `${bubble.sizePx}px`,
                  height: `${bubble.sizePx}px`,
                  marginLeft: `-${bubble.sizePx / 2}px`,
                }}
                initial={{ y: 0, x: 0, opacity: isInitialVisible ? 0.94 : 0, scale: 0.85 }}
                animate={{
                  y: [0, -760],
                  x: [0, bubble.swayPx, -bubble.swayPx * 0.85, bubble.swayPx * 0.6, 0],
                  opacity: [isInitialVisible ? 0.94 : 0, 0.98, 0.96, 0.92, 0],
                  scale: [0.9, 1, 1.04, 0.98, 0.92],
                }}
                exit={{ scale: 1.42, opacity: 0, transition: { duration: 0.16 } }}
                transition={{
                  duration: bubble.durationMs / 1000,
                  delay: isInitialVisible ? 0 : bubble.delayMs / 1000,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              >
                <button
                  type="button"
                  onClick={(e) => handlePopBubble(bubble, e)}
                  aria-label={`Pop love bubble ${bubble.id}`}
                  data-testid="love-bubble"
                  className="group relative flex h-full w-full cursor-pointer items-center justify-center rounded-full border transition-transform duration-150 hover:scale-110 active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5a1222]"
                  style={{
                    background: palette.bg,
                    borderColor: palette.border,
                    boxShadow: `inset 0 6px 14px rgba(255,255,255,0.72), 0 10px 24px ${palette.glow}`,
                  }}
                >
                  {/* Specular highlight */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-[14%] left-[19%] h-[22%] w-[34%] -rotate-25 rounded-full bg-white/75 blur-[0.6px]"
                  />
                  {/* Delicate heart inside bubble */}
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="pointer-events-none transition-transform duration-200 group-hover:scale-115"
                    style={{
                      width: `${Math.round(bubble.sizePx * 0.36 * bubble.heartScale)}px`,
                      height: `${Math.round(bubble.sizePx * 0.36 * bubble.heartScale)}px`,
                      fill: palette.heart,
                      opacity: 0.78,
                    }}
                  >
                    <path d="M12 20.6c-.3 0-.6-.1-.8-.3C6.1 16 3 12.9 3 9.2 3 6.3 5.2 4 8 4c1.6 0 3.1.8 4 2.1C12.9 4.8 14.4 4 16 4c2.8 0 5 2.3 5 5.2 0 3.7-3.1 6.8-8.2 11.1-.2.2-.5.3-.8.3Z" />
                  </svg>
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {/* Pop particle bursts */}
        {bursts.map((burst) => {
          const palette = HUE_STYLES[burst.hueVariant];
          return (
            <div
              key={burst.id}
              aria-hidden="true"
              className="pointer-events-none fixed z-30"
              style={{ left: burst.x, top: burst.y }}
            >
              {/* Expanding delicate ripple ring */}
              <motion.span
                className="absolute -top-6 -left-6 h-12 w-12 rounded-full border-2"
                style={{ borderColor: palette.heart }}
                initial={{ scale: 0.4, opacity: 0.85 }}
                animate={{ scale: 2.2, opacity: 0 }}
                transition={{ duration: 0.46, ease: 'easeOut' }}
              />
              {/* Radial micro-hearts and droplets */}
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, idx) => {
                const rad = (deg * Math.PI) / 180;
                const dist = idx % 2 === 0 ? 54 : 38;
                return (
                  <motion.span
                    key={deg}
                    className="absolute -top-1.5 -left-1.5"
                    initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                    animate={{
                      x: Math.cos(rad) * dist,
                      y: Math.sin(rad) * dist - 8,
                      scale: 0.25,
                      opacity: 0,
                    }}
                    transition={{ duration: 0.56, ease: [0.16, 1, 0.3, 1] }}
                  >
                    {idx % 2 === 0 ? (
                      <svg
                        viewBox="0 0 24 24"
                        className="h-3.5 w-3.5"
                        style={{ fill: palette.heart }}
                      >
                        <path d="M12 20.6c-.3 0-.6-.1-.8-.3C6.1 16 3 12.9 3 9.2 3 6.3 5.2 4 8 4c1.6 0 3.1.8 4 2.1C12.9 4.8 14.4 4 16 4c2.8 0 5 2.3 5 5.2 0 3.7-3.1 6.8-8.2 11.1-.2.2-.5.3-.8.3Z" />
                      </svg>
                    ) : (
                      <span
                        className="block h-2 w-2 rounded-full"
                        style={{ backgroundColor: palette.heart, opacity: 0.7 }}
                      />
                    )}
                  </motion.span>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Centered editorial invitation — pointer-events-none except button so bubbles behind remain poppable */}
      <div className="pointer-events-none relative z-20 mx-auto flex max-w-md flex-col items-center px-6 text-center">
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          style={{
            fontFamily: "'Cormorant Garamond', Georgia, serif",
            letterSpacing: '0.22em',
            color: '#5a1222',
          }}
          className="text-sm font-semibold uppercase"
        >
          MEMORIVA
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.12 }}
          style={{
            fontFamily: "'Cormorant Garamond', Georgia, serif",
            color: '#2a1218',
          }}
          className="mt-3 text-4xl leading-tight font-medium italic sm:text-5xl"
        >
          A memory is floating toward you.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.24 }}
          style={{
            fontFamily: "'Jost', system-ui, sans-serif",
            color: '#6f5a58',
          }}
          className="mt-3 text-base"
        >
          Tap the love bubbles to pop them before your gift box arrives.
        </motion.p>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-6 flex flex-col items-center gap-3"
        >
          <span
            aria-live="polite"
            data-testid="bubble-pop-counter"
            style={{
              fontFamily: "'Jost', system-ui, sans-serif",
              color: '#5a1222',
              backgroundColor: 'rgba(255, 250, 245, 0.86)',
              borderColor: '#d9c3b3',
            }}
            className="rounded-full border px-4 py-1.5 text-sm font-medium shadow-xs"
          >
            {poppedCount === 0
              ? 'Pop any love bubble'
              : `Love bubbles popped: ${poppedCount}`}
          </span>

          <button
            type="button"
            onClick={finishStage}
            className="pointer-events-auto mt-1 cursor-pointer rounded-[40px] border border-[#5a1222]/30 bg-[#fffaf5]/90 px-6 py-2.5 text-sm font-medium text-[#5a1222] transition-colors hover:bg-[#5a1222] hover:text-[#fbefe6] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5a1222]"
            style={{ fontFamily: "'Jost', system-ui, sans-serif" }}
          >
            Reveal your gift box
          </button>
        </motion.div>
      </div>
    </motion.div>
  );
};
