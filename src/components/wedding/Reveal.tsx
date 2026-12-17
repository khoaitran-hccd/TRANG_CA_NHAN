import React, { useEffect, useRef, useState } from 'react';

type RevealVariant = 'fade-up' | 'morph' | 'slide-left' | 'slide-right';

interface RevealProps {
  children: React.ReactNode;
  variant?: RevealVariant;
  delayMs?: number;
  className?: string;
}

export const Reveal: React.FC<RevealProps> = ({
  children,
  variant = 'morph',
  delayMs = 0,
  className = '',
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const hiddenClass: Record<RevealVariant, string> = {
    'fade-up': 'opacity-0 translate-y-8',
    morph: 'opacity-0 translate-y-6 scale-[0.96] blur-[4px]',
    'slide-left': 'opacity-0 -translate-x-7',
    'slide-right': 'opacity-0 translate-x-7',
  };

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={`transition-all duration-700 ease-out will-change-transform ${
        visible ? 'opacity-100 translate-y-0 translate-x-0 scale-100 blur-0' : hiddenClass[variant]
      } ${className}`}
    >
      {children}
    </div>
  );
};
