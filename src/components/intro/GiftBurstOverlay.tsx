import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { createBurstGifts, type BurstGiftItem, type GiftBurstKind } from '../../introRules';

interface GiftBurstOverlayProps {
  visitorName: string;
}

function renderGiftSvg(kind: GiftBurstKind): React.ReactNode {
  switch (kind) {
    case 'mini-classic':
      return (
        <svg viewBox="0 0 48 48" className="h-11 w-11 drop-shadow-md" aria-hidden="true">
          <rect x="6" y="16" width="36" height="26" rx="3" fill="#f7f2eb" stroke="#d9c3b3" />
          <rect x="4" y="11" width="40" height="8" rx="2.5" fill="#fffaf5" stroke="#d9c3b3" />
          <rect x="21" y="11" width="6" height="31" fill="#17110f" />
          <path d="M24 11 C17 3, 10 6, 13 11 Z M24 11 C31 3, 38 6, 35 11 Z" fill="#17110f" />
        </svg>
      );
    case 'mini-premium':
      return (
        <svg viewBox="0 0 48 48" className="h-11 w-11 drop-shadow-md" aria-hidden="true">
          <rect x="6" y="16" width="36" height="26" rx="3" fill="#1d1a1b" />
          <rect x="4" y="11" width="40" height="8" rx="2.5" fill="#2b2628" />
          <rect x="21" y="11" width="6" height="31" fill="#4b4245" />
          <path d="M24 11 C17 3, 10 6, 13 11 Z M24 11 C31 3, 38 6, 35 11 Z" fill="#594f52" />
        </svg>
      );
    case 'mini-luxury':
      return (
        <svg viewBox="0 0 48 48" className="h-12 w-12 drop-shadow-md" aria-hidden="true">
          <rect x="6" y="16" width="36" height="26" rx="3" fill="#6a1426" />
          <rect x="4" y="11" width="40" height="8" rx="2.5" fill="#7d192e" />
          <rect x="21" y="11" width="6" height="31" fill="#9c2640" />
          <path d="M24 11 C17 3, 10 6, 13 11 Z M24 11 C31 3, 38 6, 35 11 Z" fill="#b13350" />
        </svg>
      );
    case 'letter':
      return (
        <svg viewBox="0 0 48 36" className="h-9 w-11 drop-shadow-md" aria-hidden="true">
          <rect x="2" y="2" width="44" height="32" rx="3" fill="#fffaf5" stroke="#d9c3b3" />
          <path d="M3 4 L24 20 L45 4" fill="none" stroke="#c8ab96" strokeWidth="1.8" />
          <circle cx="24" cy="19" r="4.5" fill="#6a1426" />
        </svg>
      );
    case 'polaroid':
      return (
        <svg viewBox="0 0 42 48" className="h-11 w-10 drop-shadow-md" aria-hidden="true">
          <rect x="2" y="2" width="38" height="44" rx="2.5" fill="#fffaf5" stroke="#d9c3b3" />
          <rect x="6" y="6" width="30" height="26" rx="1.5" fill="#e6c8bc" />
          <circle cx="15" cy="15" r="3.5" fill="#fff4eb" />
          <path d="M7 31 L16 21 L24 28 L29 23 L35 31 Z" fill="#8c2038" opacity="0.55" />
        </svg>
      );
    case 'heart-charm':
      return (
        <svg viewBox="0 0 32 32" className="h-8 w-8 drop-shadow-sm" aria-hidden="true">
          <path
            d="M16 27.2c-.4 0-.8-.1-1.1-.4C8.1 21.1 4 17 4 12.1 4 8.2 7 5 10.8 5c2.2 0 4.2 1.1 5.2 2.8C17 6.1 19 5 21.2 5 25 5 28 8.2 28 12.1c0 4.9-4.1 9-10.9 14.7-.3.3-.7.4-1.1.4Z"
            fill="#8c2038"
          />
        </svg>
      );
    case 'chocolate':
      return (
        <svg viewBox="0 0 40 28" className="h-7 w-10 drop-shadow-sm" aria-hidden="true">
          <rect x="2" y="3" width="36" height="22" rx="3" fill="#3a201b" />
          <rect x="11" y="3" width="18" height="22" fill="#d9b489" />
          <rect x="14" y="9" width="12" height="10" rx="1.5" fill="#5a1222" />
        </svg>
      );
    case 'ribbon-curl':
    default:
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
          <path
            d="M6 28 C12 18, 22 24, 24 14 C26 6, 16 4, 15 10 C14 15, 25 18, 31 8"
            fill="none"
            stroke="#8c2038"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}

export const GiftBurstOverlay: React.FC<GiftBurstOverlayProps> = ({ visitorName }) => {
  const gifts: BurstGiftItem[] = useMemo(() => createBurstGifts(36), []);

  const confettiPieces = useMemo(
    () =>
      Array.from({ length: 32 }, (_, i) => ({
        id: i,
        x: ((i * 31 + 7) % 94) + 3,
        delay: (i % 8) * 0.05,
        duration: 1.3 + (i % 5) * 0.16,
        rotate: (i % 2 === 0 ? 1 : -1) * (180 + (i % 4) * 90),
        color: ['#5a1222', '#a82a45', '#e7a9b4', '#d8b08c', '#fffaf5'][i % 5],
        width: i % 3 === 0 ? 10 : 7,
        height: i % 3 === 0 ? 6 : 12,
      })),
    []
  );

  return (
    <motion.div
      className="fixed inset-0 flex items-center justify-center overflow-hidden"
      style={{
        background:
          'radial-gradient(circle at 50% 50%, rgba(255, 250, 245, 0.96) 0%, rgba(246, 237, 228, 0.94) 60%, rgba(235, 217, 206, 0.9) 100%)',
      }}
      initial={{ opacity: 1 }}
      animate={{ opacity: [1, 1, 0] }}
      transition={{ duration: 2.35, times: [0, 0.72, 1], ease: 'easeInOut' }}
      data-testid="gift-burst-stage"
    >
      {/* Expanding golden-rose shockwave & warm light flash */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute h-40 w-40 rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(255,244,226,0.98) 0%, rgba(231,169,180,0.6) 45%, transparent 72%)',
        }}
        initial={{ scale: 0.4, opacity: 0.95 }}
        animate={{ scale: 9, opacity: 0 }}
        transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
      />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute h-48 w-48 rounded-full border-2 border-[#8c2038]/40"
        initial={{ scale: 0.5, opacity: 0.9 }}
        animate={{ scale: 6.2, opacity: 0 }}
        transition={{ duration: 0.95, ease: 'easeOut' }}
      />

      {/* Bursting Gift Box Base + Flying Lid */}
      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center">
        {/* Lid blasting upward and tumbling away */}
        <motion.div
          className="h-14 w-60 rounded-t-[10px] rounded-b-[5px]"
          style={{
            background: 'linear-gradient(180deg, #7f1b31 0%, #5e1122 100%)',
            boxShadow: '0 14px 28px rgba(42, 18, 24, 0.28)',
          }}
          initial={{ y: 0, x: 0, rotate: 0, opacity: 1 }}
          animate={{ y: [0, -240, -440], x: [0, -52, -110], rotate: [0, -22, -46], opacity: [1, 0.95, 0] }}
          transition={{ duration: 1.15, times: [0, 0.45, 1], ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="mx-auto h-full w-10 bg-[#a82c48]" />
        </motion.div>

        {/* Box body recoiling and gracefully dissolving */}
        <motion.div
          className="h-40 w-56 rounded-b-[12px]"
          style={{
            background: 'linear-gradient(160deg, #6f1629 0%, #4a0c1a 100%)',
            boxShadow: '0 22px 46px rgba(42, 18, 24, 0.28)',
          }}
          initial={{ scale: 1, y: 0, opacity: 1 }}
          animate={{ scale: [1.1, 0.94, 0.72], y: [0, 32, 170], opacity: [1, 0.92, 0] }}
          transition={{ duration: 1.3, times: [0, 0.45, 1], ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="mx-auto h-full w-10 bg-[#9c2640]" />
        </motion.div>
      </div>

      {/* 36 Scattered Celebratory Gifts erupting radially from the gift box */}
      <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
        {gifts.map((item) => {
          const rad = (item.angleDeg * Math.PI) / 180;
          const midX = Math.cos(rad) * item.velocityPx * 0.95;
          const farX = Math.cos(rad) * item.velocityPx * 1.48;
          const endX = Math.cos(rad) * item.velocityPx * 1.65;
          const peakY = Math.sin(rad) * item.velocityPx * 1.15 - 64;
          const floatY = peakY + 55;
          const endY = peakY + 260;

          return (
            <motion.div
              key={item.id}
              className="absolute"
              initial={{ x: 0, y: 12, scale: 0.35, rotate: 0, opacity: 1 }}
              animate={{
                x: [0, midX, farX, endX],
                y: [12, peakY, floatY, endY],
                scale: [0.4, item.scale * 1.28, item.scale * 1.12, item.scale * 0.88],
                rotate: [0, item.spinDeg * 0.45, item.spinDeg * 0.85, item.spinDeg],
                opacity: [0.2, 1, 1, 0],
              }}
              transition={{
                duration: 2.15,
                delay: item.delayMs / 1000,
                times: [0, 0.28, 0.74, 1],
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              {renderGiftSvg(item.kind)}
            </motion.div>
          );
        })}
      </div>

      {/* Celebratory Confetti Shower */}
      <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden" aria-hidden="true">
        {confettiPieces.map((c) => (
          <motion.span
            key={c.id}
            className="absolute top-[-24px] rounded-[2px]"
            style={{
              left: `${c.x}%`,
              width: `${c.width}px`,
              height: `${c.height}px`,
              backgroundColor: c.color,
            }}
            initial={{ y: -20, rotate: 0, opacity: 0.2 }}
            animate={{
              y: [-20, 260, 620, 980],
              rotate: [0, c.rotate * 0.35, c.rotate * 0.75, c.rotate],
              opacity: [0.2, 1, 0.92, 0],
            }}
            transition={{ duration: c.duration + 0.3, delay: c.delay, times: [0, 0.25, 0.75, 1], ease: 'easeIn' }}
          />
        ))}
      </div>

      {/* Emotional crest caption dead-center before landing page reveal */}
      <motion.div
        className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center px-6 text-center"
        initial={{ opacity: 0, scale: 0.9, y: 12 }}
        animate={{ opacity: [0, 1, 1, 0], scale: [0.9, 1, 1.02, 1.05], y: [12, 0, -4, -10] }}
        transition={{ duration: 2.05, delay: 0.2, times: [0, 0.24, 0.76, 1] }}
      >
        <p
          className="text-xs font-medium tracking-[0.24em] uppercase"
          style={{ fontFamily: "'Jost', system-ui, sans-serif", color: '#5a1222' }}
        >
          MEMORIVA
        </p>
        <p
          className="mt-2 rounded-full bg-[#fffaf5]/75 px-6 py-2 text-3xl font-medium italic shadow-[0_12px_32px_rgba(90,18,34,0.12)] backdrop-blur-[2px] sm:text-5xl"
          style={{
            fontFamily: "'Cormorant Garamond', Georgia, serif",
            color: '#2a1218',
          }}
        >
          {visitorName ? `Welcome inside, ${visitorName}.` : 'Your memories are ready.'}
        </p>
      </motion.div>
    </motion.div>
  );
};
