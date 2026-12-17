import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  Check,
  Clock,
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
import { MusicPlayer } from '../components/wedding/MusicPlayer';
import { createDefaultWedding, THEMES } from '../data/presets';
import {
  getFirstPublishedWedding,
  getWeddingBySlug,
  listRsvps,
  submitRsvp,
} from '../lib/storage';
import { RsvpEntry, WeddingData } from '../types/wedding';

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
  const [copiedAcc, setCopiedAcc] = useState<string | null>(null);

  const [rsvps, setRsvps] = useState<RsvpEntry[]>([]);
  const [guestName, setGuestName] = useState('');
  const [phone, setPhone] = useState('');
  const [attending, setAttending] = useState<'yes' | 'no' | 'maybe'>('yes');
  const [guestCount, setGuestCount] = useState(1);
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
          listRsvps(data.id)
            .then((items) => mounted && setRsvps(items))
            .catch(() => {});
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
      const created = await submitRsvp({
        weddingId: wedding.id,
        guestName: guestName.trim(),
        phone: phone.trim(),
        attending,
        guestCount: attending === 'yes' ? guestCount : 0,
        eventChoice,
        wish: wish.trim(),
      });
      setRsvps((prev) => [created, ...prev]);
      setGuestName('');
      setPhone('');
      setWish('');
      setSubmittedOk(true);
      setTimeout(() => setSubmittedOk(false), 4000);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <Loader2 className="h-8 w-8 animate-spin text-rose-700" />
      </div>
    );
  }

  if (notFound || !wedding) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-stone-50 p-6 text-center">
        <Heart className="h-12 w-12 text-rose-300 mb-3" />
        <h1 className="text-2xl font-serif-wedding font-bold text-stone-800">
          Không tìm thấy thiệp cưới
        </h1>
        <p className="text-sm text-stone-500 mt-1 mb-5">
          Đường dẫn có thể chưa đúng hoặc thiệp chưa được xuất bản.
        </p>
        <Link
          to="/"
          className="rounded-full bg-rose-800 px-5 py-2.5 text-sm font-medium text-white hover:bg-rose-900"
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

  return (
    <div className={`min-h-screen ${theme.bgPage} ${theme.textPrimary} relative overflow-x-hidden`}>
      <FallingEffects type={wedding.effect} />
      <MusicPlayer
        enabled={wedding.music.enabled}
        title={wedding.music.title}
        url={wedding.music.url}
        autoPlayOnInteract={wedding.music.autoPlayOnInteract}
      />

      {/* 1. HERO COVER — Sắc sảo, khung viền editorial */}
      <section className="relative min-h-[92vh] flex items-center justify-center text-center text-white p-4 sm:p-8">
        {wedding.heroImageUrl && (
          <img
            src={wedding.heroImageUrl}
            alt="Wedding Hero"
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/40 to-black/75" />

        <div className="relative z-10 w-full max-w-3xl border border-white/30 px-6 py-14 sm:px-12 sm:py-16 backdrop-blur-[2px]">
          <p className="uppercase tracking-[0.42em] text-[11px] sm:text-xs text-white/85 font-medium">
            Save The Date
          </p>
          <h1 className="font-script text-5xl sm:text-7xl md:text-8xl leading-tight mt-4 drop-shadow">
            {wedding.groom.shortName} <span className="text-rose-200">&amp;</span>{' '}
            {wedding.bride.shortName}
          </h1>
          <div className="mt-6 inline-flex items-center gap-4 border-y border-white/45 py-2 px-7 text-xs sm:text-sm uppercase tracking-[0.28em]">
            <span>{formattedDate}</span>
          </div>
          <p className="mt-6 text-xs sm:text-sm text-white/85 max-w-md mx-auto leading-relaxed font-light">
            Trân trọng kính mời Quý vị đến chung vui trong ngày hạnh phúc của hai chúng tôi
          </p>
          <div className="mt-8">
            <a
              href="#invitation"
              className="inline-flex items-center gap-2 border border-white bg-white/95 px-7 py-3 text-xs uppercase tracking-[0.2em] font-semibold text-stone-900 hover:bg-white transition"
            >
              <span>Xem Thiệp Mời</span>
            </a>
          </div>
        </div>
      </section>

      {/* 2. LỜI MỜI & ĐẾM NGƯỢC — Lồng ghép ảnh cặp đôi song hành */}
      <section id="invitation" className="py-16 sm:py-20 px-4">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="md:col-span-5">
            <div className={`relative p-2.5 border ${theme.border} ${theme.bgCard} shadow-md`}>
              <div className="aspect-[4/5] overflow-hidden bg-stone-200">
                <img
                  src={invitePhoto}
                  alt="Ảnh cặp đôi"
                  className="h-full w-full object-cover"
                />
              </div>
              <p className={`pt-2.5 pb-1 text-center font-script text-2xl ${theme.accent}`}>
                {wedding.groom.shortName} &amp; {wedding.bride.shortName}
              </p>
            </div>
          </div>

          <div className="md:col-span-7 space-y-6 text-center md:text-left">
            <div className="space-y-3">
              <p className={`text-xs uppercase tracking-[0.35em] font-semibold ${theme.accent}`}>
                Thư Mời Cưới
              </p>
              <h2 className="font-serif-wedding text-3xl sm:text-5xl font-semibold leading-tight">
                {wedding.invitationGreeting}
              </h2>
              <div className={`h-px w-16 ${theme.accentBg} mx-auto md:mx-0`} />
              <p className={`text-sm sm:text-base leading-relaxed ${theme.textMuted}`}>
                {wedding.invitationMessage}
              </p>
            </div>

            <div className="pt-2">
              <p className={`text-[11px] uppercase tracking-[0.25em] ${theme.textMuted} mb-3`}>
                Đếm ngược đến ngày trọng đại • {formattedDate}
              </p>
              <div className="grid grid-cols-4 gap-2.5 sm:gap-4 max-w-md mx-auto md:mx-0">
                {[
                  { label: 'Ngày', val: countdown.days },
                  { label: 'Giờ', val: countdown.hours },
                  { label: 'Phút', val: countdown.minutes },
                  { label: 'Giây', val: countdown.seconds },
                ].map((item) => (
                  <div
                    key={item.label}
                    className={`${theme.bgCard} border ${theme.border} py-3.5 text-center shadow-xs`}
                  >
                    <div
                      className={`text-2xl sm:text-3xl font-bold font-serif-wedding ${theme.accent}`}
                    >
                      {String(item.val).padStart(2, '0')}
                    </div>
                    <div className={`text-[11px] uppercase tracking-wider mt-0.5 ${theme.textMuted}`}>
                      {item.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. SONG HÀNH: CHÚ RỂ & CÔ DÂU + GIA ĐÌNH HAI BÊN */}
      <section className={`py-16 sm:py-20 px-4 ${theme.bgAccentSoft} border-y ${theme.border}`}>
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12 space-y-2">
            <p className={`text-xs uppercase tracking-[0.35em] font-semibold ${theme.accent}`}>
              Song Hành Trăm Năm
            </p>
            <h2 className="font-serif-wedding text-3xl sm:text-5xl font-semibold">
              Chú Rể &amp; Cô Dâu
            </h2>
          </div>

          <div className="relative grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10 items-stretch">
            {/* Biểu tượng "&" kết nối song hành ở giữa trên desktop */}
            <div
              className={`hidden md:flex absolute left-1/2 top-44 -translate-x-1/2 z-10 h-14 w-14 rounded-full ${theme.bgCard} border ${theme.border} items-center justify-center shadow-md font-serif-wedding italic text-2xl ${theme.accent}`}
            >
              &amp;
            </div>

            {[
              { role: 'Chú Rể • Nhà Trai', person: wedding.groom },
              { role: 'Cô Dâu • Nhà Gái', person: wedding.bride },
            ].map(({ role, person }) => (
              <div
                key={role}
                className={`${theme.bgCard} border ${theme.border} p-6 sm:p-8 flex flex-col justify-between shadow-sm`}
              >
                <div className="space-y-4 text-center">
                  {person.photoUrl && (
                    <div className="aspect-[4/4] max-w-[260px] mx-auto overflow-hidden border border-stone-200 bg-stone-100">
                      <img
                        src={person.photoUrl}
                        alt={person.fullName}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                  <div>
                    <span className={`text-[11px] uppercase tracking-[0.28em] font-semibold ${theme.accent}`}>
                      {role}
                    </span>
                    <h3 className="font-script text-4xl sm:text-5xl mt-1.5">{person.fullName}</h3>
                  </div>
                  {person.bio && (
                    <p className={`text-sm italic leading-relaxed ${theme.textMuted}`}>
                      “{person.bio}”
                    </p>
                  )}
                </div>

                <div className={`mt-6 pt-5 border-t ${theme.border} text-center text-xs sm:text-sm space-y-1.5`}>
                  <p>
                    Con ông: <strong className="font-semibold">{person.fatherName}</strong>
                  </p>
                  <p>
                    Con bà: <strong className="font-semibold">{person.motherName}</strong>
                  </p>
                  <p className={`text-xs ${theme.textMuted} pt-1`}>{person.familyAddress}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. LỊCH TRÌNH TRỌNG ĐẠI: ĂN HỎI • ĂN CƯỚI • BẢN ĐỒ */}
      <section className="py-16 sm:py-20 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12 space-y-2">
            <p className={`text-xs uppercase tracking-[0.35em] font-semibold ${theme.accent}`}>
              Lịch Trình Hôn Lễ
            </p>
            <h2 className="font-serif-wedding text-3xl sm:text-5xl font-semibold">
              Ngày Cưới, Ăn Hỏi &amp; Tiệc Cưới
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {wedding.events.map((evt, index) => {
              const dt = evt.dateTime ? new Date(evt.dateTime) : null;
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
                : evt.dateTime;

              return (
                <div
                  key={evt.id}
                  className={`${theme.bgCard} border ${theme.border} overflow-hidden shadow-sm flex flex-col`}
                >
                  <div className="p-6 sm:p-7 space-y-4 flex-1">
                    <div className="flex items-center justify-between border-b border-stone-200 pb-3">
                      <span className={`text-[11px] uppercase tracking-[0.25em] font-semibold ${theme.accent}`}>
                        Sự kiện 0{index + 1}
                      </span>
                      {timeOnly && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold bg-stone-900 text-white px-3 py-1">
                          <Clock className="h-3.5 w-3.5" />
                          {timeOnly}
                        </span>
                      )}
                    </div>

                    <h3 className={`font-serif-wedding text-2xl sm:text-3xl font-bold ${theme.accent}`}>
                      {evt.title}
                    </h3>

                    <div className="space-y-2.5 text-sm">
                      <div className="flex items-start gap-2.5">
                        <Calendar className="h-4 w-4 mt-0.5 shrink-0 text-stone-400" />
                        <div>
                          <p className="font-semibold capitalize">{dateOnly}</p>
                          {evt.lunarDate && (
                            <p className={`text-xs ${theme.textMuted}`}>{evt.lunarDate}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-stone-400" />
                        <div>
                          <p className="font-semibold">{evt.venueName}</p>
                          <p className={`text-xs ${theme.textMuted}`}>{evt.address}</p>
                        </div>
                      </div>
                    </div>

                    {evt.mapShareUrl && (
                      <div className="pt-2">
                        <a
                          href={evt.mapShareUrl}
                          target="_blank"
                          rel="noreferrer"
                          className={`inline-flex items-center gap-2 ${theme.accentBg} ${theme.accentHover} px-5 py-2.5 text-xs uppercase tracking-wider font-semibold text-white transition`}
                        >
                          <Navigation className="h-3.5 w-3.5" />
                          <span>Chỉ đường Google Maps</span>
                        </a>
                      </div>
                    )}
                  </div>

                  {evt.mapEmbedUrl && (
                    <div className="h-52 w-full border-t border-stone-200 bg-stone-100">
                      <iframe
                        title={evt.title}
                        src={evt.mapEmbedUrl}
                        className="w-full h-full border-0"
                        loading="lazy"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. CÂU CHUYỆN SONG HÀNH (Lồng ghép ảnh cặp đôi trực tiếp vào từng mốc) */}
      {wedding.story.length > 0 && (
        <section className={`py-16 sm:py-20 px-4 ${theme.bgAccentSoft} border-y ${theme.border}`}>
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-12 space-y-2">
              <p className={`text-xs uppercase tracking-[0.35em] font-semibold ${theme.accent}`}>
                Khoảnh Khắc &amp; Kỷ Niệm
              </p>
              <h2 className="font-serif-wedding text-3xl sm:text-5xl font-semibold">
                Câu Chuyện Tình Yêu
              </h2>
            </div>

            <div className="space-y-10">
              {wedding.story.map((item, idx) => {
                const photo = item.imageUrl || wedding.gallery[idx % Math.max(wedding.gallery.length, 1)];
                const reverse = idx % 2 === 1;
                return (
                  <div
                    key={item.id}
                    className={`grid grid-cols-1 md:grid-cols-12 gap-6 items-center ${theme.bgCard} border ${theme.border} p-4 sm:p-6 shadow-sm`}
                  >
                    {photo && (
                      <div
                        className={`md:col-span-5 ${reverse ? 'md:order-2' : 'md:order-1'}`}
                      >
                        <div className="aspect-[4/3] overflow-hidden bg-stone-100">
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
                      <span className={`text-xs font-semibold uppercase tracking-[0.25em] ${theme.accent}`}>
                        {item.date}
                      </span>
                      <h3 className="font-serif-wedding text-2xl sm:text-3xl font-bold">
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

      {/* 6. HỘP MỪNG CƯỚI (Tinh tế: ẩn STK & QR, chỉ hiện khi khách bấm chọn) */}
      {(wedding.groom.bankAccount ||
        wedding.bride.bankAccount ||
        wedding.groom.qrUrl ||
        wedding.bride.qrUrl) && (
        <section className="py-16 px-4">
          <div className="max-w-2xl mx-auto">
            <div
              className={`${theme.bgCard} border ${theme.border} p-8 sm:p-10 text-center shadow-sm space-y-5`}
            >
              <div className="inline-flex items-center justify-center h-12 w-12 rounded-full bg-rose-50 text-rose-700 border border-rose-100">
                <Gift className="h-5 w-5" />
              </div>
              <div className="space-y-2">
                <h2 className="font-serif-wedding text-3xl sm:text-4xl font-semibold">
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
                  className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 ${theme.accentBg} ${theme.accentHover} px-6 py-3 text-xs uppercase tracking-wider font-semibold text-white shadow-sm transition`}
                >
                  <Heart className="h-4 w-4" />
                  <span>Mừng Chú Rể ({wedding.groom.shortName})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGiftModalRole('bride')}
                  className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 border ${theme.border} bg-white px-6 py-3 text-xs uppercase tracking-wider font-semibold ${theme.accent} hover:bg-stone-50 shadow-sm transition`}
                >
                  <Heart className="h-4 w-4" />
                  <span>Mừng Cô Dâu ({wedding.bride.shortName})</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 7. XÁC NHẬN THAM DỰ (RSVP) & SỔ LƯU BÚT */}
      <section className={`py-16 px-4 ${theme.bgAccentSoft} border-t ${theme.border}`}>
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">
          <form
            onSubmit={handleRsvpSubmit}
            className={`${theme.bgCard} border ${theme.border} p-6 sm:p-8 shadow-sm space-y-4`}
          >
            <h2 className="font-serif-wedding text-2xl sm:text-3xl font-semibold">
              Xác Nhận Tham Dự &amp; Lời Chúc
            </h2>
            <input
              required
              placeholder="Tên của bạn *"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              className="w-full border border-stone-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-rose-700"
            />
            <input
              placeholder="Số điện thoại (không bắt buộc)"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full border border-stone-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-rose-700"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={attending}
                onChange={(e) => setAttending(e.target.value as 'yes' | 'no' | 'maybe')}
                className="border border-stone-300 px-3 py-2.5 text-sm bg-white"
              >
                <option value="yes">Sẽ tham dự</option>
                <option value="maybe">Chưa chắc chắn</option>
                <option value="no">Rất tiếc, không đến được</option>
              </select>
              <input
                type="number"
                min={1}
                max={20}
                value={guestCount}
                disabled={attending !== 'yes'}
                onChange={(e) => setGuestCount(Number(e.target.value) || 1)}
                placeholder="Số người"
                className="border border-stone-300 px-3 py-2.5 text-sm disabled:bg-stone-100"
              />
            </div>

            {wedding.events.length > 0 && (
              <select
                value={eventChoice}
                onChange={(e) => setEventChoice(e.target.value)}
                className="w-full border border-stone-300 px-3 py-2.5 text-sm bg-white"
              >
                {wedding.events.map((evt) => (
                  <option key={evt.id} value={evt.title}>
                    {evt.title}
                  </option>
                ))}
              </select>
            )}

            <textarea
              rows={3}
              placeholder="Gửi lời chúc đến cô dâu chú rể..."
              value={wish}
              onChange={(e) => setWish(e.target.value)}
              className="w-full border border-stone-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-rose-700"
            />

            <button
              type="submit"
              disabled={submitting}
              className={`w-full inline-flex items-center justify-center gap-2 ${theme.accentBg} ${theme.accentHover} px-4 py-3 text-xs uppercase tracking-wider font-semibold text-white transition disabled:opacity-50`}
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>Gửi Xác Nhận</span>
            </button>

            {submittedOk && (
              <p className="text-xs text-emerald-700 font-medium text-center">
                Cảm ơn bạn đã xác nhận và gửi lời chúc!
              </p>
            )}
          </form>

          {/* Guestbook */}
          <div className="space-y-4">
            <h3 className="font-serif-wedding text-2xl sm:text-3xl font-semibold">
              Sổ Lưu Bút ({rsvps.filter((r) => r.wish).length})
            </h3>
            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {rsvps.filter((r) => r.wish).length === 0 ? (
                <p className={`text-sm ${theme.textMuted}`}>
                  Hãy là người đầu tiên gửi lời chúc mừng đến cặp đôi!
                </p>
              ) : (
                rsvps
                  .filter((r) => r.wish)
                  .map((r) => (
                    <div
                      key={r.id}
                      className={`${theme.bgCard} border ${theme.border} p-4 shadow-xs`}
                    >
                      <p className="font-semibold text-sm">{r.guestName}</p>
                      <p className={`text-sm mt-1 ${theme.textMuted}`}>{r.wish}</p>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 8. LỜI CẢM ƠN & CHỮ KÝ KẾT THÚC */}
      <footer className="py-16 px-4 border-t border-stone-200 bg-white">
        <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          {closingPhoto && (
            <div className="md:col-span-5">
              <div className={`p-2 border ${theme.border} bg-stone-50 shadow-sm`}>
                <div className="aspect-[4/3] overflow-hidden">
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
            <p className={`text-xs uppercase tracking-[0.35em] font-semibold ${theme.accent}`}>
              Lời Cảm Ơn
            </p>
            <h2 className="font-serif-wedding text-3xl sm:text-4xl font-semibold">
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
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setGiftModalRole(null)}
          >
            <div
              className="relative w-full max-w-sm rounded-2xl bg-white p-6 sm:p-7 shadow-2xl border border-stone-200 text-center space-y-5"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setGiftModalRole(null)}
                className="absolute top-4 right-4 rounded-full p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                aria-label="Đóng"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="space-y-1">
                <p className={`text-xs uppercase tracking-widest ${theme.accent}`}>
                  Hộp Mừng Cưới
                </p>
                <h3 className="font-serif-wedding text-2xl font-semibold text-stone-900">
                  {giftModalRole === 'groom'
                    ? `Mừng Chú Rể — ${wedding.groom.shortName}`
                    : `Mừng Cô Dâu — ${wedding.bride.shortName}`}
                </h3>
              </div>

              <div className="grid grid-cols-2 rounded-full bg-stone-100 p-1 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setGiftModalRole('groom')}
                  className={`rounded-full py-1.5 transition ${
                    giftModalRole === 'groom'
                      ? 'bg-white text-stone-900 shadow-xs'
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
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  Nhà Gái ({wedding.bride.shortName})
                </button>
              </div>

              {qrSrc ? (
                <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-3 inline-block">
                  <img
                    src={qrSrc}
                    alt={`QR ${person.fullName}`}
                    className="h-52 w-52 mx-auto rounded-lg object-contain bg-white"
                  />
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-stone-200 py-10 text-xs text-stone-400">
                  Chưa cập nhật ảnh mã QR
                </div>
              )}

              <div className="rounded-xl bg-stone-50 border border-stone-200/80 p-3.5 text-sm space-y-1">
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
                  className={`w-full inline-flex items-center justify-center gap-2 rounded-full ${theme.accentBg} ${theme.accentHover} px-4 py-2.5 text-sm font-medium text-white transition`}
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
