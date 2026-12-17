import React, { useMemo } from 'react';
import { EffectType } from '../../types/wedding';

export const FallingEffects: React.FC<{ type: EffectType }> = ({ type }) => {
  const particles = useMemo(() => {
    if (type === 'none') return [];
    return Array.from({ length: 16 }).map((_, i) => ({
      id: i,
      left: `${(i * 6.5 + (i % 3) * 2) % 98}%`,
      delay: `${(i * 0.7) % 8}s`,
      duration: `${9 + (i % 5) * 2}s`,
      size: 12 + (i % 4) * 4,
    }));
  }, [type]);

  if (type === 'none') return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden" aria-hidden="true">
      {particles.map((p) => (
        <span
          key={p.id}
          className="animate-petal absolute -top-8 select-none opacity-75"
          style={{
            left: p.left,
            animationDelay: p.delay,
            animationDuration: p.duration,
            fontSize: `${p.size}px`,
          }}
        >
          {type === 'hearts' ? '❤️' : '✨'}
        </span>
      ))}
    </div>
  );
};
