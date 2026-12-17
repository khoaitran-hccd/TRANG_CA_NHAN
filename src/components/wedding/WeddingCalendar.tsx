import React from 'react';
import { Heart } from 'lucide-react';
import { EventLocation } from '../../types/wedding';
import { GoldCorners, GoldDivider } from './LuxuryOrnaments';

interface WeddingCalendarProps {
  weddingDate: string;
  events: EventLocation[];
}

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export const WeddingCalendar: React.FC<WeddingCalendarProps> = ({
  weddingDate,
  events,
}) => {
  const baseDate = new Date(weddingDate);
  const year = Number.isNaN(baseDate.getTime()) ? 2027 : baseDate.getFullYear();
  const month = Number.isNaN(baseDate.getTime()) ? 1 : baseDate.getMonth(); // 0-indexed

  const firstDayJs = new Date(year, month, 1).getDay(); // 0 = Sun
  const startOffset = (firstDayJs + 6) % 7; // Convert to Mon = 0 .. Sun = 6
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Map day-of-month -> event title for events in this month/year
  const markedDays = new Map<number, string>();
  events.forEach((evt) => {
    if (!evt.dateTime) return;
    const d = new Date(evt.dateTime);
    if (!Number.isNaN(d.getTime()) && d.getFullYear() === year && d.getMonth() === month) {
      markedDays.set(d.getDate(), evt.title);
    }
  });

  if (markedDays.size === 0 && !Number.isNaN(baseDate.getTime())) {
    markedDays.set(baseDate.getDate(), 'Ngày Cưới');
  }

  const cells: Array<number | null> = [
    ...Array.from({ length: startOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const monthLabel = `Tháng ${String(month + 1).padStart(2, '0')} / ${year}`;

  return (
    <div className="relative max-w-md mx-auto rounded-3xl bg-gradient-to-b from-white via-[#fffdf9] to-[#faf4ea] border-2 border-[#d4af37]/70 ring-1 ring-inset ring-[#d4af37]/30 p-6 sm:p-8 shadow-xl shadow-stone-400/20 text-center">
      <GoldCorners />

      <div className="space-y-1.5 mb-5">
        <p className="text-[11px] uppercase tracking-[0.28em] text-[#991b1b]/80 font-semibold">
          Lịch Hôn Lễ
        </p>
        <h3 className="font-serif-wedding text-2xl sm:text-3xl font-bold text-[#881337]">
          {monthLabel}
        </h3>
        <GoldDivider />
      </div>

      {/* Thứ trong tuần */}
      <div className="grid grid-cols-7 gap-1 mb-2">
        {WEEKDAYS.map((w) => (
          <div
            key={w}
            className="text-[11px] font-semibold uppercase tracking-wider text-[#991b1b]/75 py-1"
          >
            {w}
          </div>
        ))}
      </div>

      {/* Các ngày trong tháng */}
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((day, idx) => {
          if (!day) return <div key={`empty-${idx}`} className="h-10" />;
          const eventTitle = markedDays.get(day);
          const isMarked = Boolean(eventTitle);

          return (
            <div
              key={day}
              title={eventTitle || undefined}
              className="relative h-10 flex items-center justify-center"
            >
              {isMarked ? (
                <div className="relative flex items-center justify-center w-10 h-10">
                  <Heart className="h-9 w-9 text-[#991b1b] fill-[#991b1b] drop-shadow-sm animate-heartbeat" />
                  <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-[#fde68a] pb-0.5">
                    {day}
                  </span>
                </div>
              ) : (
                <span className="text-xs sm:text-sm font-medium text-stone-700">{day}</span>
              )}
            </div>
          );
        })}
      </div>

      {/* Chú thích 2 ngày đánh dấu */}
      {markedDays.size > 0 && (
        <div className="mt-5 pt-4 border-t border-dashed border-[#d4af37]/50 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs">
          {Array.from(markedDays.entries()).map(([d, title]) => (
            <div key={d} className="inline-flex items-center gap-1.5 text-stone-700">
              <Heart className="h-3.5 w-3.5 text-[#991b1b] fill-[#991b1b]" />
              <span>
                <strong className="text-[#881337]">
                  {String(d).padStart(2, '0')}/{String(month + 1).padStart(2, '0')}:
                </strong>{' '}
                {title}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
