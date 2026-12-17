import React, { useMemo } from 'react';
import { EffectType } from '../../types/wedding';

const SYMBOLS = ['🌸', '❤️', '🌺', '💕', '🌸', '💗'];

export const FallingEffects: React.FC<{ type: EffectType }> = ({ type }) => {
  const particles = useMemo(() => {
    if (type === 'none') return [];
    return Array.from({ length: 18 }).map((_, i) => ({
      id: i,
      left: `${(i * 5.7 + (i % 4) * 2.1) % 97}%`,
      delay: `${(i * 0.65) % 9}s`,
      duration: `${8.5 + (i % 5) * 1.9}s`,
      size: 13 + (i % 4) * 4,
      symbol: type === 'hearts' ? (i % 2 === 0 ? '❤️' : '💕') : SYMBOLS[i % SYMBOLS.length],
    }));
  }, [type]);

  if (type === 'none') return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden" aria-hidden="true">
      {particles.map((p) => (
        <span
          key={p.id}
          className="animate-petal absolute -top-10 select-none opacity-80 drop-shadow-xs"
          style={{
            left: p.left,
            animationDelay: p.delay,
            animationDuration: p.duration,
            fontSize: `${p.size}px`,
          }}
        >
          {p.symbol}
        </span>
      ))}
    </div>
  );
};
