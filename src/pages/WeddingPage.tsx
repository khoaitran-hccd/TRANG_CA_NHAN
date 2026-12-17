import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  Check,
  Copy,
  Gift,
  Heart,
  Loader2,
  MapPin,
  Navigation,
  Send,
  X,
} from 'lucide-react';
import { FallingEffects } from '../components/wedding/FallingEffects';
import { GoldCorners, GoldDivider } from '../components/wedding/LuxuryOrnaments';
import { MusicPlayer } from '../components/wedding/MusicPlayer';
import { Reveal } from '../components/wedding/Reveal';
import { SoftSelect } from '../components/wedding/SoftSelect';
import { WeddingCalendar } from '../components/wedding/WeddingCalendar';
import { createDefaultWedding, THEMES } from '../data/presets';
import {
  getFirstPublishedWedding,
  getWeddingBySlug,
  submitRsvp,
} from '../lib/storage';
import { WeddingData } from '../types/wedding';

const BANK_CODE_MAP: Record<string, string> = {
  vietcombank: 'VCB',
  vcb: 'VCB',
  techcombank: 'TCB',
  tcb: 'TCB',
  mbbank: 'MB',
  mb: 'MB',
  acb: 'ACB',
  bidv: 'BIDV',
  vietinbank: 'ICB',
  vpbank: 'VPB',
  tpbank: 'TPB',
  sacombank: 'STB',
  agribank: 'VBA',
  vib: 'VIB',
  hdbank: 'HDB',
  shb: 'SHB',
  ocb: 'OCB',
  msb: 'MSB',
};

function getQrImageUrl(qrUrl: string, bankName: string, account: string, owner: string): string {
  if (qrUrl?.trim()) return qrUrl.trim();
  const normalized = bankName.toLowerCase().replace(/\s+/g, '');
  const code = Object.entries(BANK_CODE_MAP).find(([k]) => normalized.includes(k))?.[1];
  if (code && account.trim()) {
    return `https://img.vietqr.io/image/${code}-${encodeURIComponent(
      account.trim()
    )}-compact2.png?accountName=${encodeURIComponent(owner.trim())}`;
  }
  return '';
}

function getTimeLeft(targetIso: string) {
  const diff = new Date(targetIso).getTime() - Date.now();
  if (Number.isNaN(diff) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

export const WeddingPage: React.FC = () => {
  const { slug: paramSlug } = useParams();
  const [searchParams] = useSearchParams();
  const querySlug = searchParams.get('c') || searchParams.get('id');
  const activeSlug = paramSlug || querySlug || '';

  const [wedding, setWedding] = useState<WeddingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [countdown, setCountdown] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [giftModalRole, setGiftModalRole] = useState<'groom' | 'bride' | null>(null);
  const [rsvpOpen, setRsvpOpen] = useState(false);
  const [copiedAcc, setCopiedAcc] = useState<string | null>(null);

  const [guestName, setGuestName] = useState('');
  const [attending, setAttending] = useState<'yes' | 'no' | 'maybe'>('yes');
  const [eventChoice, setEventChoice] = useState('');
  const [wish, setWish] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedOk, setSubmittedOk] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setNotFound(false);

    const load = async () => {
      try {
        const data = activeSlug
          ? await getWeddingBySlug(activeSlug)
          : await getFirstPublishedWedding();

        if (!mounted) return;
        if (!data) {
          if (!activeSlug) {
            setWedding(createDefaultWedding());
          } else {
            setNotFound(true);
          }
        } else {
          setWedding(data);
          document.title = `Thiệp Cưới ${data.groom.shortName} & ${data.bride.shortName}`;
          if (data.events[0]) setEventChoice(data.events[0].title);
        }
      } catch {
        if (mounted) setNotFound(true);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    load();
    return () => {
      mounted = false;
    };
  }, [activeSlug]);

  useEffect(() => {
    if (!wedding?.weddingDate) return;
    setCountdown(getTimeLeft(wedding.weddingDate));
    const timer = setInterval(() => {
      setCountdown(getTimeLeft(wedding.weddingDate));
    }, 1000);
    return () => clearInterval(timer);
  }, [wedding?.weddingDate]);

  const handleRsvpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wedding || !guestName.trim()) return;
    setSubmitting(true);
    try {
      await submitRsvp({
        weddingId: wedding.id,
        guestName: guestName.trim(),
        phone: '',
        attending,
        guestCount: attending === 'yes' ? 1 : 0,
        eventChoice,
        wish: wish.trim(),
      });
      setGuestName('');
      setWish('');
      setSubmittedOk(true);
      setTimeout(() => setSubmittedOk(false), 4500);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fff9f7]">
        <Loader2 className="h-8 w-8 animate-spin text-rose-500" />
      </div>
    );
  }

  if (notFound || !wedding) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#fff9f7] p-6 text-center">
        <Heart className="h-12 w-12 text-rose-300 mb-3" />
        <h1 className="text-2xl font-serif-wedding font-bold text-stone-800">
          Không tìm thấy thiệp cưới
        </h1>
        <p className="text-sm text-stone-500 mt-1 mb-5">
          Đường dẫn có thể chưa đúng hoặc thiệp chưa được xuất bản.
        </p>
        <Link
          to="/"
          className="rounded-full bg-gradient-to-r from-rose-500 to-pink-500 px-6 py-2.5 text-sm font-medium text-white shadow-md shadow-rose-200 hover:opacity-95"
        >
          Về trang chủ
        </Link>
      </div>
    );
  }

  const theme = THEMES[wedding.theme] || THEMES['luxury-burgundy'];
  const formattedDate = new Date(wedding.weddingDate).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const invitePhoto = wedding.gallery[0] || wedding.heroImageUrl;
  const closingPhoto =
    wedding.gallery[wedding.gallery.length - 1] || wedding.gallery[1] || wedding.heroImageUrl;

  return (
    <div className={`min-h-screen ${theme.bgPage} ${theme.textPrimary} relative overflow-x-hidden`}>
      <FallingEffects type={wedding.effect} />
      <MusicPlayer
        enabled={wedding.music.enabled}
        title={wedding.music.title}
        url={wedding.music.url}
        autoPlayOnInteract={wedding.music.autoPlayOnInteract}
      />

      {/* 1. HERO COVER — Full 100dvh không bị hở dải trắng bên dưới */}
      <section className="relative min-h-[100dvh] flex items-center justify-center text-center text-white p-4 sm:p-8">
        {wedding.heroImageUrl && (
          <img
            src={wedding.heroImageUrl}
            alt="Wedding Hero"
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/35 to-[#3b0a0a]/80" />

        <div className="animate-hero-morph relative z-10 w-full max-w-2xl rounded-[2rem] border border-[#d4af37]/60 bg-black/25 px-6 py-12 sm:px-12 sm:py-16 backdrop-blur-md shadow-2xl">
          <GoldCorners />
          <h1 className="font-script text-[48px] sm:text-7xl md:text-8xl leading-tight drop-shadow flex flex-col items-center">
            <span className="whitespace-nowrap">{wedding.groom.shortName}</span>
            <Heart className="h-7 w-7 sm:h-10 sm:w-10 text-[#f3d078] fill-[#f3d078] my-2 sm:my-3 animate-heartbeat" />
            <span className="whitespace-nowrap">{wedding.bride.shortName}</span>
          </h1>
          <div className="mt-6 inline-flex items-center gap-3 rounded-full border border-[#d4af37]/60 bg-black/25 px-6 py-2 text-xs sm:text-sm font-medium tracking-[0.22em] text-[#fde68a]">
            <span>{formattedDate}</span>
          </div>
          <p className="mt-5 text-sm text-white/90 max-w-md mx-auto leading-relaxed">
            Trân trọng kính mời Quý vị đến chung vui trong ngày hạnh phúc của hai chúng tôi
          </p>
          <div className="mt-8">
            <a
              href="#invitation"
              className={`inline-flex items-center gap-2 rounded-full ${theme.accentBg} ${theme.accentHover} border border-[#e5c98b]/50 px-8 py-3.5 text-sm font-semibold text-white shadow-lg shadow-black/30 hover:scale-[1.03] transition`}
            >
              <Heart className="h-4 w-4 fill-white" />
              <span>Mở Thiệp Mời</span>
            </a>
          </div>
        </div>
      </section>

      {/* 2. LỜI MỜI: CHÚ RỂ & CÔ DÂU SONG HÀNH HAI BÊN + ẢNH TỈ LỆ DÀI */}
      <section id="invitation" className="py-14 sm:py-20 px-3 sm:px-4">
        <div className="max-w-6xl mx-auto space-y-10 sm:space-y-12">
          {/* Lời mời */}
          <Reveal variant="morph">
            <div className="text-center max-w-2xl mx-auto space-y-3 px-2">
              <span className="inline-block rounded-full px-4 py-1 text-xs font-semibold uppercase tracking-widest bg-[#991b1b] text-[#fde68a] border border-[#d4af37]/60 shadow-xs">
                Thư Mời Cưới
              </span>
              <h2 className="font-serif-wedding text-3xl sm:text-5xl font-semibold text-[#7f1d1d]">
                {wedding.invitationGreeting}
              </h2>
              <p className={`text-sm sm:text-base leading-relaxed ${theme.textMuted}`}>
                {wedding.invitationMessage}
              </p>
            </div>
          </Reveal>

          {/* Bố cục song hành: Trên mobile ảnh ở trên, 2 nhà nằm 2 bên dưới; Trên desktop Nhà Trai - Ảnh - Nhà Gái */}
          <div className="grid grid-cols-2 md:grid-cols-12 gap-3 sm:gap-6 lg:gap-8 items-center">
            {/* Nhà Trai (Trái) — Bỏ nhãn Nhà Trai */}
            <Reveal variant="slide-left" delayMs={100} className="col-span-1 md:col-span-4 order-2 md:order-1 h-full">
              <div className="h-full rounded-2xl sm:rounded-3xl bg-white border-2 border-[#d4af37]/60 overflow-hidden shadow-lg shadow-stone-300/30 flex flex-col justify-between">
                <div className="h-1.5 w-full bg-gradient-to-r from-[#7f1d1d] via-[#991b1b] to-[#7f1d1d]" />
                <div className="p-3.5 sm:p-6 text-center flex-1 flex flex-col justify-between space-y-3 sm:space-y-4">
                  <div className="space-y-2.5 sm:space-y-3 pt-1">
                    {wedding.groom.photoUrl && (
                      <img
                        src={wedding.groom.photoUrl}
                        alt={wedding.groom.fullName}
                        className="h-16 w-16 sm:h-28 sm:w-28 rounded-full object-cover mx-auto border-2 sm:border-4 border-[#d4af37]/70 shadow"
                      />
                    )}
                    <div className="min-h-[3.5rem] sm:min-h-[4rem] flex flex-col justify-center">
                      <p className="text-[11px] sm:text-xs text-[#991b1b]/70 font-medium">Chú Rể</p>
                      <h3 className="font-script text-[32px] sm:text-4xl text-[#7f1d1d] mt-0.5 leading-tight whitespace-nowrap">
                        {wedding.groom.shortName}
                      </h3>
                    </div>
                    {wedding.groom.bio && (
                      <p className={`hidden sm:block text-xs italic leading-relaxed ${theme.textMuted}`}>
                        “{wedding.groom.bio}”
                      </p>
                    )}
                  </div>
                  <div className="pt-2.5 sm:pt-4 border-t border-[#d4af37]/40 text-[11px] sm:text-sm space-y-1">
                    <p className="font-semibold text-stone-800">{wedding.groom.fatherName}</p>
                    <p className="font-semibold text-stone-800">{wedding.groom.motherName}</p>
                    <p className={`text-[10px] sm:text-xs ${theme.textMuted} pt-0.5`}>{wedding.groom.familyAddress}</p>
                  </div>
                </div>
              </div>
            </Reveal>

            {/* Ảnh cặp đôi tỉ lệ dài */}
            <Reveal variant="morph" className="col-span-2 md:col-span-4 order-1 md:order-2">
              <div className="max-w-[270px] sm:max-w-[320px] md:max-w-none mx-auto rounded-[1.75rem] sm:rounded-[2rem] p-2 sm:p-2.5 bg-white border-2 border-[#d4af37]/70 shadow-xl shadow-stone-400/25">
                <div className="aspect-[2/3] overflow-hidden rounded-[1.35rem] sm:rounded-[1.5rem] bg-[#faf6f0]">
                  <img
                    src={invitePhoto}
                    alt="Ảnh cặp đôi"
                    className="h-full w-full object-cover"
                  />
                </div>
                <p className="py-2 text-center font-script text-2xl text-[#991b1b] flex items-center justify-center gap-1.5">
                  <span>{wedding.groom.shortName}</span>
                  <Heart className="h-4 w-4 text-[#b45309] fill-[#991b1b]" />
                  <span>{wedding.bride.shortName}</span>
                </p>
              </div>
            </Reveal>

            {/* Nhà Gái (Phải) — Bỏ nhãn Nhà Gái */}
            <Reveal variant="slide-right" delayMs={100} className="col-span-1 md:col-span-4 order-3 h-full">
              <div className="h-full rounded-2xl sm:rounded-3xl bg-white border-2 border-[#d4af37]/60 overflow-hidden shadow-lg shadow-stone-300/30 flex flex-col justify-between">
                <div className="h-1.5 w-full bg-gradient-to-r from-[#7f1d1d] via-[#991b1b] to-[#7f1d1d]" />
                <div className="p-3.5 sm:p-6 text-center flex-1 flex flex-col justify-between space-y-3 sm:space-y-4">
                  <div className="space-y-2.5 sm:space-y-3 pt-1">
                    {wedding.bride.photoUrl && (
                      <img
                        src={wedding.bride.photoUrl}
                        alt={wedding.bride.fullName}
                        className="h-16 w-16 sm:h-28 sm:w-28 rounded-full object-cover mx-auto border-2 sm:border-4 border-[#d4af37]/70 shadow"
                      />
                    )}
                    <div className="min-h-[3.5rem] sm:min-h-[4rem] flex flex-col justify-center">
                      <p className="text-[11px] sm:text-xs text-[#991b1b]/70 font-medium">Cô Dâu</p>
                      <h3 className="font-script text-[32px] sm:text-4xl text-[#7f1d1d] mt-0.5 leading-tight whitespace-nowrap">
                        {wedding.bride.shortName}
                      </h3>
                    </div>
                    {wedding.bride.bio && (
                      <p className={`hidden sm:block text-xs italic leading-relaxed ${theme.textMuted}`}>
                        “{wedding.bride.bio}”
                      </p>
                    )}
                  </div>
                  <div className="pt-2.5 sm:pt-4 border-t border-[#d4af37]/40 text-[11px] sm:text-sm space-y-1">
                    <p className="font-semibold text-stone-800">{wedding.bride.fatherName}</p>
                    <p className="font-semibold text-stone-800">{wedding.bride.motherName}</p>
                    <p className={`text-[10px] sm:text-xs ${theme.textMuted} pt-0.5`}>{wedding.bride.familyAddress}</p>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ĐẾM NGƯỢC — Đặt sau thông tin 2 người, trước Lễ Ăn Hỏi & Thành Hôn */}
      <section className="pb-14 sm:pb-16 px-4">
        <Reveal variant="morph">
          <div className="max-w-md mx-auto text-center space-y-3">
          <p className={`text-xs uppercase tracking-[0.22em] font-semibold ${theme.accent}`}>
            Đếm ngược đến ngày chung đôi • {formattedDate}
          </p>
          <div className="grid grid-cols-4 gap-2.5 sm:gap-3.5">
            {[
              { label: 'Ngày', val: countdown.days },
              { label: 'Giờ', val: countdown.hours },
              { label: 'Phút', val: countdown.minutes },
              { label: 'Giây', val: countdown.seconds },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl bg-gradient-to-b from-[#991b1b] to-[#7f1d1d] border border-[#d4af37]/70 py-3 text-center shadow-md"
              >
                <div className="text-2xl sm:text-3xl font-bold font-serif-wedding text-[#fde68a]">
                  {String(item.val).padStart(2, '0')}
                </div>
                <div className="text-[11px] font-medium mt-0.5 text-white/90">
                  {item.label}
                </div>
              </div>
            ))}
          </div>
        </div>
        </Reveal>
      </section>

      {/* 3. LỄ ĂN HỎI & LỄ THÀNH HÔN — KHUNG HOA VĂN SANG TRỌNG + BẢNG LỊCH TRÁI TIM + 2 NÚT NHÀ CÔ DÂU / NHÀ CHÚ RỂ */}
      {wedding.events.length > 0 && (
        <section className={`py-14 sm:py-20 px-4 ${theme.bgAccentSoft} border-y ${theme.border}`}>
          <div className="max-w-5xl mx-auto space-y-8 sm:space-y-10">
            <div className="text-center space-y-2.5">
              <span className="inline-block rounded-full bg-[#991b1b] text-[#fde68a] border border-[#d4af37]/60 px-4 py-1 text-xs font-semibold uppercase tracking-[0.22em] shadow-xs">
                Lịch Trình Hôn Lễ
              </span>
              <h2 className="font-serif-wedding text-[26px] sm:text-5xl font-semibold text-[#7f1d1d] leading-snug">
                <span className="whitespace-nowrap">Lễ Ăn Hỏi</span> •{' '}
                <span className="whitespace-nowrap">Lễ Thành Hôn</span>
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 items-stretch">
              {wedding.events.map((evt, idx) => {
                const dt = evt.dateTime ? new Date(evt.dateTime) : null;
                const validDt = dt && !Number.isNaN(dt.getTime());
                const dateOnly = validDt
                  ? dt.toLocaleDateString('vi-VN', {
                      weekday: 'long',
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                    })
                  : evt.dateTime;

                return (
                  <Reveal
                    key={evt.id}
                    variant={idx % 2 === 0 ? 'slide-left' : 'slide-right'}
                    delayMs={idx * 120}
                    className="h-full"
                  >
                  <div
                    className="h-full relative rounded-3xl bg-gradient-to-b from-white via-[#fffdf9] to-[#faf4ea] border-2 border-[#d4af37]/70 ring-1 ring-inset ring-[#d4af37]/30 shadow-xl shadow-stone-400/20 overflow-hidden flex flex-col"
                  >
                    <GoldCorners />

                    {/* Tiêu đề hoa văn sang trọng */}
                    <div className="px-6 pt-8 pb-4 text-center space-y-2">
                      <h3 className="font-serif-wedding text-2xl sm:text-3xl font-bold text-[#881337] tracking-wide">
                        {evt.title}
                      </h3>
                      <GoldDivider />
                    </div>

                    {/* Nội dung cân đối */}
                    <div className="px-5 pb-7 sm:px-8 sm:pb-8 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-3 text-left">
                        <div className="min-h-[5.25rem] rounded-2xl bg-white/90 border border-[#d4af37]/45 p-4 flex items-center gap-3.5 shadow-xs">
                          <div className="h-10 w-10 rounded-full bg-[#991b1b] border border-[#d4af37]/60 flex items-center justify-center text-[#fde68a] shadow-xs shrink-0">
                            <Calendar className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] uppercase tracking-wider text-[#991b1b]/75 font-semibold">
                              Thời gian
                            </p>
                            <p className="font-semibold text-sm sm:text-base text-stone-800 capitalize mt-0.5">
                              {dateOnly}
                            </p>
                            {evt.lunarDate && (
                              <p className="text-xs text-stone-500 mt-0.5">{evt.lunarDate}</p>
                            )}
                          </div>
                        </div>

                        <div className="min-h-[5.75rem] rounded-2xl bg-white/90 border border-[#d4af37]/45 p-4 flex items-center gap-3.5 shadow-xs">
                          <div className="h-10 w-10 rounded-full bg-[#991b1b] border border-[#d4af37]/60 flex items-center justify-center text-[#fde68a] shadow-xs shrink-0">
                            <MapPin className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] uppercase tracking-wider text-[#991b1b]/75 font-semibold">
                              Địa điểm
                            </p>
                            <p className="font-semibold text-sm sm:text-base text-stone-800 mt-0.5">
                              {evt.venueName}
                            </p>
                            <p className="text-xs text-stone-500 mt-0.5 leading-relaxed">
                              {evt.address}
                            </p>
                          </div>
                        </div>
                      </div>

                      {evt.note && (
                        <p className="text-center text-xs sm:text-sm italic font-medium text-[#881337] pt-2 border-t border-dashed border-[#d4af37]/50">
                          {evt.note}
                        </p>
                      )}
                    </div>
                  </div>
                  </Reveal>
                );
              })}
            </div>

            {/* 2 nút Nhà Cô Dâu & Nhà Chú Rể đặt cạnh nhau bên dưới */}
            {wedding.events.some((e) => e.mapShareUrl) && (
              <Reveal variant="fade-up">
                <div className="grid grid-cols-2 gap-3 sm:gap-5 max-w-lg mx-auto pt-1">
                  {wedding.events.map((evt, idx) => {
                    if (!evt.mapShareUrl) return null;
                    const directionText =
                      evt.directionLabel || (idx === 0 ? 'Nhà Cô Dâu' : 'Nhà Chú Rể');
                    return (
                      <a
                        key={`dir-${evt.id}`}
                        href={evt.mapShareUrl}
                        target="_blank"
                        rel="noreferrer"
                        className={`inline-flex items-center justify-center gap-2 rounded-full ${theme.accentBg} ${theme.accentHover} border border-[#d4af37]/60 px-4 sm:px-6 py-3.5 text-xs sm:text-sm font-semibold text-white shadow-md shadow-stone-400/30 hover:scale-[1.02] transition`}
                      >
                        <Navigation className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-[#fde68a]" />
                        <span>{directionText}</span>
                      </a>
                    );
                  })}
                </div>
              </Reveal>
            )}

            {/* Bảng lịch đánh dấu khung trái tim vào 2 ngày Lễ Ăn Hỏi & Lễ Thành Hôn */}
            <Reveal variant="morph" delayMs={100}>
              <WeddingCalendar weddingDate={wedding.weddingDate} events={wedding.events} />
            </Reveal>
          </div>
        </section>
      )}

      {/* 4. CÂU CHUYỆN TÌNH YÊU (Lồng ghép ảnh cặp đôi) */}
      {wedding.story.length > 0 && (
        <section className="py-16 sm:py-20 px-4">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-12 space-y-2.5">
              <span className="inline-block rounded-full bg-[#991b1b] text-[#fde68a] border border-[#d4af37]/60 px-4 py-1 text-xs font-semibold uppercase tracking-widest shadow-xs">
                Khoảnh Khắc Kỷ Niệm
              </span>
              <h2 className="font-serif-wedding text-3xl sm:text-5xl font-semibold text-[#7f1d1d]">
                Câu Chuyện Tình Yêu
              </h2>
            </div>

            <div className="space-y-8">
              {wedding.story.map((item, idx) => {
                const photo =
                  item.imageUrl || wedding.gallery[idx % Math.max(wedding.gallery.length, 1)];
                const reverse = idx % 2 === 1;
                return (
                  <Reveal
                    key={item.id}
                    variant={reverse ? 'slide-right' : 'slide-left'}
                    delayMs={idx * 90}
                  >
                  <div
                    className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center rounded-3xl bg-white border-2 border-[#d4af37]/60 p-4 sm:p-6 shadow-lg shadow-stone-300/25"
                  >
                    {photo && (
                      <div
                        className={`md:col-span-5 ${reverse ? 'md:order-2' : 'md:order-1'}`}
                      >
                        <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-[#d4af37]/40 bg-[#faf6f0]">
                          <img
                            src={photo}
                            alt={item.title}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        </div>
                      </div>
                    )}
                    <div
                      className={`${
                        photo ? 'md:col-span-7' : 'md:col-span-12'
                      } ${reverse ? 'md:order-1' : 'md:order-2'} space-y-2.5 px-2`}
                    >
                      <span className="inline-block rounded-full bg-[#991b1b] text-[#fde68a] border border-[#d4af37]/50 px-3.5 py-1 text-xs font-semibold">
                        {item.date}
                      </span>
                      <h3 className="font-serif-wedding text-2xl sm:text-3xl font-bold text-[#7f1d1d]">
                        {item.title}
                      </h3>
                      <p className={`text-sm sm:text-base leading-relaxed ${theme.textMuted}`}>
                        {item.description}
                      </p>
                    </div>
                  </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 5. HỘP MỪNG CƯỚI (Tinh tế: ẩn STK & QR, chỉ hiện khi bấm chọn) */}
      {(wedding.groom.bankAccount ||
        wedding.bride.bankAccount ||
        wedding.groom.qrUrl ||
        wedding.bride.qrUrl) && (
        <section className={`py-16 px-4 ${theme.bgAccentSoft} border-y ${theme.border}`}>
          <Reveal variant="morph">
          <div className="max-w-2xl mx-auto">
            <div className="relative rounded-3xl bg-gradient-to-b from-white via-[#fffdf9] to-[#faf4ea] border-2 border-[#d4af37]/70 ring-1 ring-inset ring-[#d4af37]/30 overflow-hidden text-center shadow-xl shadow-stone-300/30">
              <GoldCorners />
              <div className="p-8 sm:p-11 space-y-5">
                <div className="inline-flex items-center justify-center h-13 w-13 rounded-full bg-gradient-to-b from-[#991b1b] to-[#7f1d1d] text-[#fde68a] border-2 border-[#d4af37]/70 shadow-md">
                  <Gift className="h-5 w-5" />
                </div>
                <div className="space-y-2.5">
                  <h2 className="font-serif-wedding text-3xl sm:text-4xl font-semibold text-[#881337]">
                    Gửi Trao Yêu Thương
                  </h2>
                  <GoldDivider />
                  <p className={`text-sm ${theme.textMuted} max-w-md mx-auto leading-relaxed pt-1`}>
                    Sự hiện diện của Quý vị là món quà trân quý nhất. Nếu không thể đến chung vui trực
                    tiếp, Quý vị có thể gửi lời chúc và tấm lòng đến hai gia đình qua đây.
                  </p>
                </div>

                <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setGiftModalRole('groom')}
                    className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full ${theme.accentBg} ${theme.accentHover} border border-[#d4af37]/70 px-7 py-3.5 text-sm font-semibold text-white shadow-md shadow-stone-300/60 hover:scale-[1.02] transition`}
                  >
                    <Heart className="h-4 w-4 text-[#fde68a]" />
                    <span>Mừng Chú Rể ({wedding.groom.shortName})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setGiftModalRole('bride')}
                    className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full border-2 border-[#d4af37]/70 bg-white px-7 py-3.5 text-sm font-semibold ${theme.accent} hover:bg-[#f4ece2] transition`}
                  >
                    <Heart className="h-4 w-4" />
                    <span>Mừng Cô Dâu ({wedding.bride.shortName})</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
          </Reveal>
        </section>
      )}

      {/* 6. XÁC NHẬN THAM DỰ (Bấm vào mới mở form đầy đủ, có hoa văn sang trọng) */}
      <section className="py-16 px-4">
        <Reveal variant="morph">
        <div className="max-w-xl mx-auto">
          <div className="relative rounded-3xl bg-gradient-to-b from-white via-[#fffdf9] to-[#faf4ea] border-2 border-[#d4af37]/70 ring-1 ring-inset ring-[#d4af37]/30 overflow-hidden shadow-xl shadow-stone-300/30">
            <GoldCorners />

            {!rsvpOpen ? (
              <div className="p-8 sm:p-11 text-center space-y-5">
                <div className="inline-flex items-center justify-center h-12 w-12 rounded-full bg-gradient-to-b from-[#991b1b] to-[#7f1d1d] text-[#fde68a] border-2 border-[#d4af37]/70 shadow-md">
                  <Send className="h-5 w-5" />
                </div>
                <div className="space-y-2.5">
                  <h2 className="font-serif-wedding text-3xl sm:text-4xl font-semibold text-[#881337]">
                    Xác Nhận Tham Dự
                  </h2>
                  <GoldDivider />
                  <p className={`text-sm ${theme.textMuted} max-w-md mx-auto leading-relaxed pt-1`}>
                    Sự hiện diện của bạn là niềm hạnh phúc của hai gia đình. Hãy xác nhận tham dự để chúng mình đón tiếp chu đáo nhé!
                  </p>
                </div>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setRsvpOpen(true)}
                    className={`inline-flex items-center justify-center gap-2 rounded-full ${theme.accentBg} ${theme.accentHover} border border-[#d4af37]/70 px-8 py-3.5 text-sm font-semibold text-white shadow-md shadow-stone-300/60 hover:scale-[1.02] transition`}
                  >
                    <Send className="h-4 w-4 text-[#fde68a]" />
                    <span>Xác Nhận Tham Dự</span>
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleRsvpSubmit}
                className="p-7 sm:p-9 space-y-5 animate-hero-morph"
              >
                <button
                  type="button"
                  onClick={() => setRsvpOpen(false)}
                  className="absolute top-4 right-4 z-10 rounded-full p-1.5 text-stone-400 hover:bg-[#f4ece2] hover:text-[#991b1b] transition"
                  aria-label="Thu gọn"
                  title="Thu gọn"
                >
                  <X className="h-5 w-5" />
                </button>

                <div className="text-center space-y-2">
                  <h2 className="font-serif-wedding text-3xl font-semibold text-[#7f1d1d]">
                    Xác Nhận Tham Dự
                  </h2>
                  <GoldDivider />
                  <p className={`text-xs sm:text-sm ${theme.textMuted}`}>
                    Cho chúng mình biết bạn sẽ đến chung vui nhé!
                  </p>
                </div>

                <div className="space-y-3.5">
                  <input
                    required
                    placeholder="Tên của bạn *"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    className="w-full rounded-2xl border border-[#d4af37]/50 bg-white px-4 py-3 text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[#991b1b] focus:ring-4 focus:ring-[#991b1b]/10 transition"
                  />

                  {/* Dropdown Tham dự */}
                  <SoftSelect
                    value={attending}
                    onChange={(val) => setAttending(val as 'yes' | 'no' | 'maybe')}
                    options={[
                      { value: 'yes', label: 'Mình chắc chắn sẽ tham dự' },
                      { value: 'maybe', label: 'Mình chưa chắc chắn, sẽ báo lại sau' },
                      { value: 'no', label: 'Rất tiếc, mình bận không đến được' },
                    ]}
                  />

                  {/* Dropdown Chọn sự kiện */}
                  {wedding.events.length > 0 && (
                    <SoftSelect
                      value={eventChoice}
                      onChange={setEventChoice}
                      options={wedding.events.map((evt) => ({
                        value: evt.title,
                        label: `Tham dự: ${evt.title}`,
                      }))}
                    />
                  )}

                  <textarea
                    rows={3}
                    placeholder="Gửi lời chúc đến cô dâu và chú rể..."
                    value={wish}
                    onChange={(e) => setWish(e.target.value)}
                    className="w-full rounded-2xl border border-[#d4af37]/50 bg-white px-4 py-3 text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[#991b1b] focus:ring-4 focus:ring-[#991b1b]/10 transition"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className={`w-full inline-flex items-center justify-center gap-2 rounded-full ${theme.accentBg} ${theme.accentHover} border border-[#d4af37]/60 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-stone-300/60 hover:scale-[1.01] transition disabled:opacity-50`}
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4 text-[#fde68a]" />
                  )}
                  <span>Gửi Xác Nhận</span>
                </button>

                {submittedOk && (
                  <p className="text-xs text-emerald-700 font-medium text-center">
                    Cảm ơn bạn đã xác nhận và gửi lời chúc đến hai gia đình!
                  </p>
                )}
              </form>
            )}
          </div>
        </div>
        </Reveal>
      </section>

      {/* 7. LỜI CẢM ƠN & CHỮ KÝ KẾT THÚC */}
      <footer className={`py-16 px-4 ${theme.bgAccentSoft} border-t ${theme.border}`}>
        <Reveal variant="fade-up">
        <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          {closingPhoto && (
            <div className="md:col-span-5">
              <div className="rounded-3xl p-2 bg-white border-2 border-[#d4af37]/60 shadow-lg">
                <div className="aspect-[4/3] overflow-hidden rounded-2xl">
                  <img
                    src={closingPhoto}
                    alt="Lời cảm ơn"
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>
          )}
          <div
            className={`${
              closingPhoto ? 'md:col-span-7 text-center md:text-left' : 'md:col-span-12 text-center'
            } space-y-3`}
          >
            <span className="inline-block rounded-full bg-[#991b1b] text-[#fde68a] border border-[#d4af37]/50 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest">
              Lời Cảm Ơn
            </span>
            <h2 className="font-serif-wedding text-3xl sm:text-4xl font-semibold text-[#7f1d1d]">
              Trân Trọng Cảm Ơn Quý Vị
            </h2>
            <p className={`text-sm leading-relaxed ${theme.textMuted}`}>
              {wedding.thankYouMessage ||
                'Chân thành cảm ơn Quý vị đã dành thời gian quý báu đến chung vui và gửi lời chúc phúc tốt đẹp nhất đến gia đình chúng tôi.'}
            </p>
            <p className="font-script text-4xl pt-2 text-[#991b1b] flex items-center justify-center md:justify-start gap-2">
              <span>{wedding.groom.shortName}</span>
              <Heart className="h-5 w-5 text-[#b45309] fill-[#991b1b]" />
              <span>{wedding.bride.shortName}</span>
            </p>
          </div>
        </div>
        </Reveal>
      </footer>

      {/* GIFT QR MODAL */}
      {giftModalRole && (() => {
        const person = giftModalRole === 'groom' ? wedding.groom : wedding.bride;
        const qrSrc = getQrImageUrl(
          person.qrUrl,
          person.bankName,
          person.bankAccount,
          person.bankOwner
        );
        return (
          <div
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setGiftModalRole(null)}
          >
            <div
              className="relative w-full max-w-sm rounded-3xl bg-white p-6 sm:p-7 shadow-2xl border-2 border-[#d4af37]/60 text-center space-y-5"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setGiftModalRole(null)}
                className="absolute top-4 right-4 rounded-full p-1.5 text-stone-400 hover:bg-[#faf6f0] hover:text-[#991b1b]"
                aria-label="Đóng"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="space-y-1">
                <p className={`text-xs uppercase tracking-widest font-semibold ${theme.accent}`}>
                  Hộp Mừng Cưới
                </p>
                <h3 className="font-serif-wedding text-2xl font-semibold text-[#7f1d1d]">
                  {giftModalRole === 'groom'
                    ? `Mừng Chú Rể — ${wedding.groom.shortName}`
                    : `Mừng Cô Dâu — ${wedding.bride.shortName}`}
                </h3>
              </div>

              <div className="grid grid-cols-2 rounded-full bg-[#faf6f0] border border-[#d4af37]/40 p-1 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setGiftModalRole('groom')}
                  className={`rounded-full py-1.5 transition ${
                    giftModalRole === 'groom'
                      ? 'bg-[#991b1b] text-[#fde68a] shadow-xs'
                      : 'text-stone-600 hover:text-[#991b1b]'
                  }`}
                >
                  Nhà Trai ({wedding.groom.shortName})
                </button>
                <button
                  type="button"
                  onClick={() => setGiftModalRole('bride')}
                  className={`rounded-full py-1.5 transition ${
                    giftModalRole === 'bride'
                      ? 'bg-[#991b1b] text-[#fde68a] shadow-xs'
                      : 'text-stone-600 hover:text-[#991b1b]'
                  }`}
                >
                  Nhà Gái ({wedding.bride.shortName})
                </button>
              </div>

              {qrSrc ? (
                <div className="rounded-2xl border border-[#d4af37]/50 bg-[#faf6f0] p-3 inline-block">
                  <img
                    src={qrSrc}
                    alt={`QR ${person.fullName}`}
                    className="h-52 w-52 mx-auto rounded-xl object-contain bg-white"
                  />
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[#d4af37]/60 py-10 text-xs text-stone-400">
                  Chưa cập nhật ảnh mã QR
                </div>
              )}

              <div className="rounded-2xl bg-[#faf6f0] border border-[#d4af37]/40 p-3.5 text-sm space-y-1">
                <p className="font-semibold text-stone-800">{person.bankName}</p>
                <p className="font-mono text-base font-bold text-[#7f1d1d] tracking-wide">
                  {person.bankAccount}
                </p>
                <p className="text-xs text-stone-500 uppercase">{person.bankOwner}</p>
              </div>

              {person.bankAccount && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(person.bankAccount);
                    setCopiedAcc(person.bankAccount);
                    setTimeout(() => setCopiedAcc(null), 2000);
                  }}
                  className={`w-full inline-flex items-center justify-center gap-2 rounded-full ${theme.accentBg} ${theme.accentHover} border border-[#d4af37]/60 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-stone-300/60 transition`}
                >
                  {copiedAcc === person.bankAccount ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Đã copy số tài khoản</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>Copy số tài khoản</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
};
