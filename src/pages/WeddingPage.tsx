import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Copy,
  Gift,
  Heart,
  Loader2,
  Map as MapIcon,
  MapPin,
  Navigation,
  Send,
  X,
} from 'lucide-react';
import { FallingEffects } from '../components/wedding/FallingEffects';
import { MusicPlayer } from '../components/wedding/MusicPlayer';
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
  const [activeEventIdx, setActiveEventIdx] = useState(0);
  const [showMap, setShowMap] = useState(false);
  const [giftModalRole, setGiftModalRole] = useState<'groom' | 'bride' | null>(null);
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

  const theme = THEMES[wedding.theme] || THEMES['rose-gold'];
  const formattedDate = new Date(wedding.weddingDate).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const invitePhoto = wedding.gallery[0] || wedding.heroImageUrl;
  const closingPhoto =
    wedding.gallery[wedding.gallery.length - 1] || wedding.gallery[1] || wedding.heroImageUrl;

  const activeEvent = wedding.events[activeEventIdx] || wedding.events[0];

  return (
    <div className={`min-h-screen ${theme.bgPage} ${theme.textPrimary} relative overflow-x-hidden`}>
      <FallingEffects type={wedding.effect} />
      <MusicPlayer
        enabled={wedding.music.enabled}
        title={wedding.music.title}
        url={wedding.music.url}
        autoPlayOnInteract={wedding.music.autoPlayOnInteract}
      />

      {/* 1. HERO COVER — Mềm mại, tươi sáng */}
      <section className="relative min-h-[90vh] flex items-center justify-center text-center text-white p-4 sm:p-8">
        {wedding.heroImageUrl && (
          <img
            src={wedding.heroImageUrl}
            alt="Wedding Hero"
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-rose-950/40 via-black/30 to-rose-950/65" />

        <div className="relative z-10 w-full max-w-2xl rounded-[2rem] border border-white/30 bg-white/10 px-6 py-12 sm:px-12 sm:py-16 backdrop-blur-md shadow-2xl">
          <span className="inline-block rounded-full bg-white/20 px-4 py-1 text-[11px] uppercase tracking-[0.3em] text-white font-medium">
            Save The Date
          </span>
          <h1 className="font-script text-5xl sm:text-7xl md:text-8xl leading-tight mt-5 drop-shadow">
            {wedding.groom.shortName} <span className="text-rose-200">&amp;</span>{' '}
            {wedding.bride.shortName}
          </h1>
          <div className="mt-5 inline-flex items-center gap-3 rounded-full border border-white/40 bg-white/15 px-6 py-2 text-xs sm:text-sm font-medium tracking-[0.22em]">
            <span>{formattedDate}</span>
          </div>
          <p className="mt-5 text-sm text-white/90 max-w-md mx-auto leading-relaxed">
            Trân trọng kính mời Quý vị đến chung vui trong ngày hạnh phúc của hai chúng tôi
          </p>
          <div className="mt-8">
            <a
              href="#invitation"
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-rose-500 to-pink-500 px-8 py-3.5 text-sm font-semibold text-white shadow-lg shadow-rose-950/30 hover:scale-[1.03] transition"
            >
              <Heart className="h-4 w-4 fill-white" />
              <span>Mở Thiệp Mời</span>
            </a>
          </div>
        </div>
      </section>

      {/* 2. LỜI MỜI: CHÚ RỂ & CÔ DÂU HAI BÊN + ẢNH TỈ LỆ DÀI Ở GIỮA */}
      <section id="invitation" className="py-16 sm:py-20 px-4">
        <div className="max-w-6xl mx-auto space-y-12">
          {/* Lời mời & Đếm ngược */}
          <div className="text-center max-w-2xl mx-auto space-y-4">
            <span className={`inline-block rounded-full px-4 py-1 text-xs font-semibold uppercase tracking-widest bg-rose-100/80 ${theme.accent}`}>
              Thư Mời Cưới
            </span>
            <h2 className="font-serif-wedding text-3xl sm:text-5xl font-semibold text-stone-800">
              {wedding.invitationGreeting}
            </h2>
            <p className={`text-sm sm:text-base leading-relaxed ${theme.textMuted}`}>
              {wedding.invitationMessage}
            </p>

            {/* Countdown */}
            <div className="pt-4 grid grid-cols-4 gap-2.5 sm:gap-4 max-w-md mx-auto">
              {[
                { label: 'Ngày', val: countdown.days },
                { label: 'Giờ', val: countdown.hours },
                { label: 'Phút', val: countdown.minutes },
                { label: 'Giây', val: countdown.seconds },
              ].map((item) => (
                <div
                  key={item.label}
                  className={`rounded-2xl ${theme.bgCard} border ${theme.border} py-3.5 text-center shadow-sm`}
                >
                  <div className={`text-2xl sm:text-3xl font-bold font-serif-wedding ${theme.accent}`}>
                    {String(item.val).padStart(2, '0')}
                  </div>
                  <div className={`text-[11px] font-medium mt-0.5 ${theme.textMuted}`}>
                    {item.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bố cục 2 bên Nhà Trai / Nhà Gái + Ảnh tỉ lệ dài ở giữa */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8 items-center">
            {/* Nhà Trai (Trái) */}
            <div className="md:col-span-4 order-2 md:order-1">
              <div
                className={`rounded-3xl ${theme.bgCard} border ${theme.border} p-6 sm:p-7 text-center shadow-sm space-y-4`}
              >
                <span className={`inline-block rounded-full bg-rose-50 px-3.5 py-1 text-xs font-semibold ${theme.accent}`}>
                  Nhà Trai
                </span>
                {wedding.groom.photoUrl && (
                  <img
                    src={wedding.groom.photoUrl}
                    alt={wedding.groom.fullName}
                    className="h-28 w-28 rounded-full object-cover mx-auto border-4 border-rose-100 shadow"
                  />
                )}
                <div>
                  <p className="text-xs text-stone-400">Chú Rể</p>
                  <h3 className="font-script text-4xl text-stone-800 mt-0.5">
                    {wedding.groom.fullName}
                  </h3>
                </div>
                {wedding.groom.bio && (
                  <p className={`text-xs italic leading-relaxed ${theme.textMuted}`}>
                    “{wedding.groom.bio}”
                  </p>
                )}
                <div className={`pt-4 border-t ${theme.border} text-xs sm:text-sm space-y-1`}>
                  <p>
                    Con ông: <strong className="font-semibold text-stone-800">{wedding.groom.fatherName}</strong>
                  </p>
                  <p>
                    Con bà: <strong className="font-semibold text-stone-800">{wedding.groom.motherName}</strong>
                  </p>
                  <p className={`text-xs ${theme.textMuted} pt-1`}>{wedding.groom.familyAddress}</p>
                </div>
              </div>
            </div>

            {/* Ảnh cặp đôi tỉ lệ dài ở giữa */}
            <div className="md:col-span-4 order-1 md:order-2">
              <div
                className={`rounded-[2rem] p-2.5 ${theme.bgCard} border ${theme.border} shadow-lg shadow-rose-100/60`}
              >
                <div className="aspect-[2/3] overflow-hidden rounded-[1.5rem] bg-rose-50">
                  <img
                    src={invitePhoto}
                    alt="Ảnh cặp đôi"
                    className="h-full w-full object-cover"
                  />
                </div>
                <p className={`py-2.5 text-center font-script text-2xl ${theme.accent}`}>
                  {wedding.groom.shortName} &amp; {wedding.bride.shortName}
                </p>
              </div>
            </div>

            {/* Nhà Gái (Phải) */}
            <div className="md:col-span-4 order-3">
              <div
                className={`rounded-3xl ${theme.bgCard} border ${theme.border} p-6 sm:p-7 text-center shadow-sm space-y-4`}
              >
                <span className={`inline-block rounded-full bg-rose-50 px-3.5 py-1 text-xs font-semibold ${theme.accent}`}>
                  Nhà Gái
                </span>
                {wedding.bride.photoUrl && (
                  <img
                    src={wedding.bride.photoUrl}
                    alt={wedding.bride.fullName}
                    className="h-28 w-28 rounded-full object-cover mx-auto border-4 border-rose-100 shadow"
                  />
                )}
                <div>
                  <p className="text-xs text-stone-400">Cô Dâu</p>
                  <h3 className="font-script text-4xl text-stone-800 mt-0.5">
                    {wedding.bride.fullName}
                  </h3>
                </div>
                {wedding.bride.bio && (
                  <p className={`text-xs italic leading-relaxed ${theme.textMuted}`}>
                    “{wedding.bride.bio}”
                  </p>
                )}
                <div className={`pt-4 border-t ${theme.border} text-xs sm:text-sm space-y-1`}>
                  <p>
                    Con ông: <strong className="font-semibold text-stone-800">{wedding.bride.fatherName}</strong>
                  </p>
                  <p>
                    Con bà: <strong className="font-semibold text-stone-800">{wedding.bride.motherName}</strong>
                  </p>
                  <p className={`text-xs ${theme.textMuted} pt-1`}>{wedding.bride.familyAddress}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. LỄ ĂN HỎI & LỄ THÀNH HÔN — 2 TRANG CHUYỂN ĐỔI RÕ RÀNG, CÂN ĐỐI */}
      {wedding.events.length > 0 && activeEvent && (
        <section className={`py-16 sm:py-20 px-4 ${theme.bgAccentSoft}`}>
          <div className="max-w-3xl mx-auto space-y-8">
            <div className="text-center space-y-2">
              <span className={`inline-block rounded-full bg-white px-4 py-1 text-xs font-semibold uppercase tracking-widest ${theme.accent} shadow-xs`}>
                Lịch Trình Hôn Lễ
              </span>
              <h2 className="font-serif-wedding text-3xl sm:text-5xl font-semibold text-stone-800">
                Thời Gian &amp; Địa Điểm
              </h2>
            </div>

            {/* Thanh chuyển 2 trang: Lễ Ăn Hỏi | Lễ Thành Hôn */}
            <div className="flex justify-center">
              <div className="inline-flex flex-wrap justify-center gap-2 rounded-full bg-white p-1.5 shadow-sm border border-rose-100">
                {wedding.events.map((evt, idx) => {
                  const isActive = idx === activeEventIdx;
                  return (
                    <button
                      key={evt.id}
                      type="button"
                      onClick={() => {
                        setActiveEventIdx(idx);
                        setShowMap(false);
                      }}
                      className={`rounded-full px-5 sm:px-7 py-2.5 text-sm font-semibold transition-all ${
                        isActive
                          ? `${theme.accentBg} text-white shadow-md shadow-rose-200/70`
                          : 'text-stone-600 hover:text-rose-600'
                      }`}
                    >
                      {evt.title}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Nội dung trang sự kiện đang chọn — To, rõ ràng, cân đối */}
            {(() => {
              const dt = activeEvent.dateTime ? new Date(activeEvent.dateTime) : null;
              const validDt = dt && !Number.isNaN(dt.getTime());
              const timeOnly = validDt
                ? dt.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
                : '';
              const dateOnly = validDt
                ? dt.toLocaleDateString('vi-VN', {
                    weekday: 'long',
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                  })
                : activeEvent.dateTime;

              const directionText =
                activeEvent.directionLabel ||
                (activeEventIdx === 0 ? 'Đường tới nhà Cô Dâu' : 'Đường tới nhà Chú Rể');

              return (
                <div
                  className={`rounded-[2rem] ${theme.bgCard} border ${theme.border} p-7 sm:p-10 shadow-lg shadow-rose-100/50 text-center space-y-6`}
                >
                  <div className="space-y-2">
                    {timeOnly && (
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-4 py-1.5 text-sm font-semibold text-rose-600">
                        <Clock className="h-4 w-4" />
                        <span>Lúc {timeOnly}</span>
                      </div>
                    )}
                    <h3 className={`font-serif-wedding text-3xl sm:text-4xl font-bold ${theme.accent}`}>
                      {activeEvent.title}
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
                    <div className="rounded-2xl bg-rose-50/50 border border-rose-100 p-4 sm:p-5 flex items-start gap-3">
                      <div className="h-10 w-10 rounded-full bg-white flex items-center justify-center text-rose-500 shadow-xs shrink-0">
                        <Calendar className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs text-stone-400 font-medium">Thời gian</p>
                        <p className="font-semibold text-base text-stone-800 capitalize mt-0.5">
                          {dateOnly}
                        </p>
                        {activeEvent.lunarDate && (
                          <p className="text-xs text-stone-500 mt-1">{activeEvent.lunarDate}</p>
                        )}
                      </div>
                    </div>

                    <div className="rounded-2xl bg-rose-50/50 border border-rose-100 p-4 sm:p-5 flex items-start gap-3">
                      <div className="h-10 w-10 rounded-full bg-white flex items-center justify-center text-rose-500 shadow-xs shrink-0">
                        <MapPin className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs text-stone-400 font-medium">Địa điểm tổ chức</p>
                        <p className="font-semibold text-base text-stone-800 mt-0.5">
                          {activeEvent.venueName}
                        </p>
                        <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                          {activeEvent.address}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Nút chỉ đường & nút bấm mở bản đồ bên dưới */}
                  <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                    {activeEvent.mapShareUrl && (
                      <a
                        href={activeEvent.mapShareUrl}
                        target="_blank"
                        rel="noreferrer"
                        className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full ${theme.accentBg} ${theme.accentHover} px-7 py-3.5 text-sm font-semibold text-white shadow-md shadow-rose-200/80 hover:scale-[1.02] transition`}
                      >
                        <Navigation className="h-4 w-4" />
                        <span>{directionText}</span>
                      </a>
                    )}

                    {activeEvent.mapEmbedUrl && (
                      <button
                        type="button"
                        onClick={() => setShowMap((prev) => !prev)}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full border border-rose-200 bg-rose-50/60 px-6 py-3.5 text-sm font-semibold text-rose-700 hover:bg-rose-100/70 transition"
                      >
                        <MapIcon className="h-4 w-4" />
                        <span>{showMap ? 'Ẩn bản đồ' : 'Xem bản đồ'}</span>
                      </button>
                    )}
                  </div>

                  {/* Bản đồ chỉ hiện khi khách bấm "Xem bản đồ" */}
                  {showMap && activeEvent.mapEmbedUrl && (
                    <div className="pt-2">
                      <div className="h-64 sm:h-72 w-full rounded-2xl overflow-hidden border border-rose-100 shadow-inner bg-stone-100">
                        <iframe
                          title={activeEvent.title}
                          src={activeEvent.mapEmbedUrl}
                          className="w-full h-full border-0"
                          loading="lazy"
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </section>
      )}

      {/* 4. CÂU CHUYỆN TÌNH YÊU (Lồng ghép ảnh cặp đôi) */}
      {wedding.story.length > 0 && (
        <section className="py-16 sm:py-20 px-4">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-12 space-y-2">
              <span className={`inline-block rounded-full bg-rose-50 px-4 py-1 text-xs font-semibold uppercase tracking-widest ${theme.accent}`}>
                Khoảnh Khắc &amp; Kỷ Niệm
              </span>
              <h2 className="font-serif-wedding text-3xl sm:text-5xl font-semibold text-stone-800">
                Câu Chuyện Tình Yêu
              </h2>
            </div>

            <div className="space-y-8">
              {wedding.story.map((item, idx) => {
                const photo =
                  item.imageUrl || wedding.gallery[idx % Math.max(wedding.gallery.length, 1)];
                const reverse = idx % 2 === 1;
                return (
                  <div
                    key={item.id}
                    className={`grid grid-cols-1 md:grid-cols-12 gap-6 items-center rounded-3xl ${theme.bgCard} border ${theme.border} p-4 sm:p-6 shadow-sm`}
                  >
                    {photo && (
                      <div
                        className={`md:col-span-5 ${reverse ? 'md:order-2' : 'md:order-1'}`}
                      >
                        <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-rose-50">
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
                      } ${reverse ? 'md:order-1' : 'md:order-2'} space-y-2 px-2`}
                    >
                      <span className={`inline-block rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold ${theme.accent}`}>
                        {item.date}
                      </span>
                      <h3 className="font-serif-wedding text-2xl sm:text-3xl font-bold text-stone-800">
                        {item.title}
                      </h3>
                      <p className={`text-sm sm:text-base leading-relaxed ${theme.textMuted}`}>
                        {item.description}
                      </p>
                    </div>
                  </div>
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
        <section className={`py-16 px-4 ${theme.bgAccentSoft}`}>
          <div className="max-w-2xl mx-auto">
            <div
              className={`rounded-3xl ${theme.bgCard} border ${theme.border} p-8 sm:p-10 text-center shadow-sm space-y-5`}
            >
              <div className="inline-flex items-center justify-center h-12 w-12 rounded-full bg-rose-50 text-rose-500 border border-rose-100">
                <Gift className="h-5 w-5" />
              </div>
              <div className="space-y-2">
                <h2 className="font-serif-wedding text-3xl sm:text-4xl font-semibold text-stone-800">
                  Gửi Trao Yêu Thương
                </h2>
                <p className={`text-sm ${theme.textMuted} max-w-md mx-auto leading-relaxed`}>
                  Sự hiện diện của Quý vị là món quà trân quý nhất. Nếu không thể đến chung vui trực
                  tiếp, Quý vị có thể gửi lời chúc và tấm lòng đến hai gia đình qua đây.
                </p>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setGiftModalRole('groom')}
                  className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full ${theme.accentBg} ${theme.accentHover} px-7 py-3.5 text-sm font-semibold text-white shadow-md shadow-rose-200/80 hover:scale-[1.02] transition`}
                >
                  <Heart className="h-4 w-4" />
                  <span>Mừng Chú Rể ({wedding.groom.shortName})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGiftModalRole('bride')}
                  className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full border border-rose-200 bg-rose-50/50 px-7 py-3.5 text-sm font-semibold ${theme.accent} hover:bg-rose-100/60 transition`}
                >
                  <Heart className="h-4 w-4" />
                  <span>Mừng Cô Dâu ({wedding.bride.shortName})</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 6. XÁC NHẬN THAM DỰ (Bỏ SĐT, bỏ Số lượng, bỏ Sổ lưu bút, dropdown mềm đẹp) */}
      <section className="py-16 px-4">
        <div className="max-w-xl mx-auto">
          <form
            onSubmit={handleRsvpSubmit}
            className={`rounded-3xl ${theme.bgCard} border ${theme.border} p-7 sm:p-9 shadow-lg shadow-rose-100/50 space-y-5`}
          >
            <div className="text-center space-y-1.5">
              <span className={`inline-block rounded-full bg-rose-50 px-3.5 py-1 text-xs font-semibold ${theme.accent}`}>
                RSVP
              </span>
              <h2 className="font-serif-wedding text-3xl font-semibold text-stone-800">
                Xác Nhận Tham Dự
              </h2>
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
                className="w-full rounded-2xl border border-rose-200 bg-rose-50/30 px-4 py-3 text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-rose-400 focus:bg-white focus:ring-4 focus:ring-rose-100 transition"
              />

              {/* Dropdown Tham dự */}
              <div className="relative">
                <select
                  value={attending}
                  onChange={(e) => setAttending(e.target.value as 'yes' | 'no' | 'maybe')}
                  className="w-full appearance-none rounded-2xl border border-rose-200 bg-rose-50/30 px-4 py-3 pr-10 text-sm font-medium text-stone-700 focus:outline-none focus:border-rose-400 focus:bg-white focus:ring-4 focus:ring-rose-100 transition cursor-pointer"
                >
                  <option value="yes">Mình chắc chắn sẽ tham dự</option>
                  <option value="maybe">Mình chưa chắc chắn, sẽ báo lại sau</option>
                  <option value="no">Rất tiếc, mình bận không đến được</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-rose-400" />
              </div>

              {/* Dropdown Chọn sự kiện */}
              {wedding.events.length > 0 && (
                <div className="relative">
                  <select
                    value={eventChoice}
                    onChange={(e) => setEventChoice(e.target.value)}
                    className="w-full appearance-none rounded-2xl border border-rose-200 bg-rose-50/30 px-4 py-3 pr-10 text-sm font-medium text-stone-700 focus:outline-none focus:border-rose-400 focus:bg-white focus:ring-4 focus:ring-rose-100 transition cursor-pointer"
                  >
                    {wedding.events.map((evt) => (
                      <option key={evt.id} value={evt.title}>
                        Tham dự: {evt.title}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-rose-400" />
                </div>
              )}

              <textarea
                rows={3}
                placeholder="Gửi lời chúc đến cô dâu & chú rể (không bắt buộc)..."
                value={wish}
                onChange={(e) => setWish(e.target.value)}
                className="w-full rounded-2xl border border-rose-200 bg-rose-50/30 px-4 py-3 text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-rose-400 focus:bg-white focus:ring-4 focus:ring-rose-100 transition"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className={`w-full inline-flex items-center justify-center gap-2 rounded-full ${theme.accentBg} ${theme.accentHover} px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-rose-200/80 hover:scale-[1.01] transition disabled:opacity-50`}
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>Gửi Xác Nhận</span>
            </button>

            {submittedOk && (
              <p className="text-xs text-emerald-600 font-medium text-center">
                Cảm ơn bạn đã xác nhận và gửi lời chúc đến hai gia đình!
              </p>
            )}
          </form>
        </div>
      </section>

      {/* 7. LỜI CẢM ƠN & CHỮ KÝ KẾT THÚC */}
      <footer className={`py-16 px-4 ${theme.bgAccentSoft} border-t ${theme.border}`}>
        <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          {closingPhoto && (
            <div className="md:col-span-5">
              <div className="rounded-3xl p-2 bg-white border border-rose-100 shadow-md">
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
            <span className={`inline-block rounded-full bg-white px-3.5 py-1 text-xs font-semibold uppercase tracking-widest ${theme.accent}`}>
              Lời Cảm Ơn
            </span>
            <h2 className="font-serif-wedding text-3xl sm:text-4xl font-semibold text-stone-800">
              Trân Trọng Cảm Ơn Quý Vị
            </h2>
            <p className={`text-sm leading-relaxed ${theme.textMuted}`}>
              {wedding.thankYouMessage ||
                'Chân thành cảm ơn Quý vị đã dành thời gian quý báu đến chung vui và gửi lời chúc phúc tốt đẹp nhất đến gia đình chúng tôi.'}
            </p>
            <p className={`font-script text-4xl pt-2 ${theme.accent}`}>
              {wedding.groom.shortName} &amp; {wedding.bride.shortName}
            </p>
          </div>
        </div>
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
              className="relative w-full max-w-sm rounded-3xl bg-white p-6 sm:p-7 shadow-2xl border border-rose-100 text-center space-y-5"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setGiftModalRole(null)}
                className="absolute top-4 right-4 rounded-full p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                aria-label="Đóng"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="space-y-1">
                <p className={`text-xs uppercase tracking-widest font-semibold ${theme.accent}`}>
                  Hộp Mừng Cưới
                </p>
                <h3 className="font-serif-wedding text-2xl font-semibold text-stone-800">
                  {giftModalRole === 'groom'
                    ? `Mừng Chú Rể — ${wedding.groom.shortName}`
                    : `Mừng Cô Dâu — ${wedding.bride.shortName}`}
                </h3>
              </div>

              <div className="grid grid-cols-2 rounded-full bg-rose-50 p-1 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setGiftModalRole('groom')}
                  className={`rounded-full py-1.5 transition ${
                    giftModalRole === 'groom'
                      ? 'bg-white text-rose-600 shadow-xs'
                      : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  Nhà Trai ({wedding.groom.shortName})
                </button>
                <button
                  type="button"
                  onClick={() => setGiftModalRole('bride')}
                  className={`rounded-full py-1.5 transition ${
                    giftModalRole === 'bride'
                      ? 'bg-white text-rose-600 shadow-xs'
                      : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  Nhà Gái ({wedding.bride.shortName})
                </button>
              </div>

              {qrSrc ? (
                <div className="rounded-2xl border border-rose-100 bg-rose-50/40 p-3 inline-block">
                  <img
                    src={qrSrc}
                    alt={`QR ${person.fullName}`}
                    className="h-52 w-52 mx-auto rounded-xl object-contain bg-white"
                  />
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-rose-200 py-10 text-xs text-stone-400">
                  Chưa cập nhật ảnh mã QR
                </div>
              )}

              <div className="rounded-2xl bg-rose-50/50 border border-rose-100 p-3.5 text-sm space-y-1">
                <p className="font-semibold text-stone-800">{person.bankName}</p>
                <p className="font-mono text-base font-bold text-stone-900 tracking-wide">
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
                  className={`w-full inline-flex items-center justify-center gap-2 rounded-full ${theme.accentBg} ${theme.accentHover} px-4 py-3 text-sm font-semibold text-white shadow-md shadow-rose-200/70 transition`}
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
