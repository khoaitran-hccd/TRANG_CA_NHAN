import React from 'react';

export const GoldCorners: React.FC = () => (
  <>
    {/* Top-Left */}
    <svg
      className="pointer-events-none absolute top-2.5 left-2.5 h-8 w-8 text-[#c59b27]/80"
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
    >
      <path d="M2 24V6C2 3.8 3.8 2 6 2H24" stroke="currentColor" strokeWidth="1.5" />
      <path d="M6 18V8C6 6.9 6.9 6 8 6H18" stroke="currentColor" strokeWidth="1" opacity="0.7" />
      <circle cx="6" cy="6" r="1.5" fill="currentColor" />
    </svg>
    {/* Top-Right */}
    <svg
      className="pointer-events-none absolute top-2.5 right-2.5 h-8 w-8 text-[#c59b27]/80 rotate-90"
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
    >
      <path d="M2 24V6C2 3.8 3.8 2 6 2H24" stroke="currentColor" strokeWidth="1.5" />
      <path d="M6 18V8C6 6.9 6.9 6 8 6H18" stroke="currentColor" strokeWidth="1" opacity="0.7" />
      <circle cx="6" cy="6" r="1.5" fill="currentColor" />
    </svg>
    {/* Bottom-Right */}
    <svg
      className="pointer-events-none absolute bottom-2.5 right-2.5 h-8 w-8 text-[#c59b27]/80 rotate-180"
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
    >
      <path d="M2 24V6C2 3.8 3.8 2 6 2H24" stroke="currentColor" strokeWidth="1.5" />
      <path d="M6 18V8C6 6.9 6.9 6 8 6H18" stroke="currentColor" strokeWidth="1" opacity="0.7" />
      <circle cx="6" cy="6" r="1.5" fill="currentColor" />
    </svg>
    {/* Bottom-Left */}
    <svg
      className="pointer-events-none absolute bottom-2.5 left-2.5 h-8 w-8 text-[#c59b27]/80 -rotate-90"
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
    >
      <path d="M2 24V6C2 3.8 3.8 2 6 2H24" stroke="currentColor" strokeWidth="1.5" />
      <path d="M6 18V8C6 6.9 6.9 6 8 6H18" stroke="currentColor" strokeWidth="1" opacity="0.7" />
      <circle cx="6" cy="6" r="1.5" fill="currentColor" />
    </svg>
  </>
);

export const GoldDivider: React.FC = () => (
  <div className="flex items-center justify-center gap-3 my-1" aria-hidden="true">
    <span className="h-px w-12 bg-gradient-to-r from-transparent to-[#c59b27]/70" />
    <svg className="h-3.5 w-3.5 text-[#c59b27]" viewBox="0 0 16 16" fill="currentColor">
      <path d="M8 0L10.2 5.8L16 8L10.2 10.2L8 16L5.8 10.2L0 8L5.8 5.8L8 0Z" />
    </svg>
    <span className="h-px w-12 bg-gradient-to-l from-transparent to-[#c59b27]/70" />
  </div>
);
