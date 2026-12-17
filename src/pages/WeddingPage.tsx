import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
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
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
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
          className="rounded-full bg-rose-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-rose-800"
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

  return (
    <div className={`min-h-screen ${theme.bgPage} ${theme.textPrimary} relative overflow-x-hidden`}>
      <FallingEffects type={wedding.effect} />
      <MusicPlayer
        enabled={wedding.music.enabled}
        title={wedding.music.title}
        url={wedding.music.url}
        autoPlayOnInteract={wedding.music.autoPlayOnInteract}
      />

      {/* HERO BANNER */}
      <section className="relative min-h-[92vh] flex items-center justify-center text-center text-white">
        {wedding.heroImageUrl && (
          <img
            src={wedding.heroImageUrl}
            alt="Wedding Hero"
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/35 to-black/70" />

        <div className="relative z-10 max-w-2xl px-6 py-12 space-y-5">
          <p className="uppercase tracking-[0.35em] text-xs sm:text-sm text-white/90">
            Save The Date
          </p>
          <h1 className="font-script text-5xl sm:text-7xl leading-tight drop-shadow">
            {wedding.groom.shortName} &amp; {wedding.bride.shortName}
          </h1>
          <div className="inline-flex items-center gap-3 border-y border-white/40 py-2 px-6 text-sm sm:text-base tracking-widest">
            <span>{formattedDate}</span>
          </div>
          <p className="text-sm sm:text-base text-white/90 max-w-lg mx-auto leading-relaxed">
            {wedding.invitationMessage}
          </p>
          <div className="pt-4">
            <a
              href="#couple"
              className="inline-flex items-center gap-2 rounded-full bg-white/95 px-6 py-3 text-sm font-semibold text-stone-900 shadow-lg hover:bg-white transition"
            >
              <Heart className="h-4 w-4 text-rose-600 fill-rose-600" />
              <span>Mở Thiệp Mời</span>
            </a>
          </div>
        </div>
      </section>

      {/* COUNTDOWN */}
      <section className="py-12 px-4">
        <div className="max-w-3xl mx-auto text-center space-y-6">
          <p className={`font-serif-wedding italic text-2xl sm:text-3xl ${theme.accent}`}>
            {wedding.invitationGreeting}
          </p>
          <div className="grid grid-cols-4 gap-3 sm:gap-5 max-w-lg mx-auto">
            {[
              { label: 'Ngày', val: countdown.days },
              { label: 'Giờ', val: countdown.hours },
              { label: 'Phút', val: countdown.minutes },
              { label: 'Giây', val: countdown.seconds },
            ].map((item) => (
              <div
                key={item.label}
                className={`rounded-2xl ${theme.bgCard} border ${theme.border} py-4 shadow-sm`}
              >
                <div className={`text-2xl sm:text-4xl font-bold font-serif-wedding ${theme.accent}`}>
                  {String(item.val).padStart(2, '0')}
                </div>
                <div className={`text-xs mt-1 ${theme.textMuted}`}>{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* COUPLE & FAMILIES */}
      <section id="couple" className="py-12 px-4">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-center font-serif-wedding text-3xl sm:text-4xl font-semibold mb-10">
            Chú Rể &amp; Cô Dâu
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {[
              { role: 'Chú Rể', person: wedding.groom },
              { role: 'Cô Dâu', person: wedding.bride },
            ].map(({ role, person }) => (
              <div
                key={role}
                className={`rounded-3xl ${theme.bgCard} border ${theme.border} p-6 sm:p-8 text-center shadow-sm space-y-4`}
              >
                {person.photoUrl && (
                  <img
                    src={person.photoUrl}
                    alt={person.fullName}
                    className="h-44 w-44 rounded-full object-cover mx-auto border-4 border-white shadow-md"
                  />
                )}
                <div>
                  <span className={`text-xs uppercase tracking-widest ${theme.accent}`}>
                    {role}
                  </span>
                  <h3 className="font-script text-4xl mt-1">{person.fullName}</h3>
                </div>
                {person.bio && (
                  <p className={`text-sm italic ${theme.textMuted}`}>{person.bio}</p>
                )}
                <div className={`pt-4 border-t ${theme.border} text-xs sm:text-sm space-y-1`}>
                  <p>
                    Con ông: <strong>{person.fatherName}</strong>
                  </p>
                  <p>
                    Con bà: <strong>{person.motherName}</strong>
                  </p>
                  <p className={theme.textMuted}>{person.familyAddress}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* LOVE STORY */}
      {wedding.story.length > 0 && (
        <section className={`py-14 px-4 ${theme.bgAccentSoft}`}>
          <div className="max-w-3xl mx-auto">
            <h2 className="text-center font-serif-wedding text-3xl sm:text-4xl font-semibold mb-10">
              Câu Chuyện Tình Yêu
            </h2>
            <div className="space-y-6">
              {wedding.story.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-2xl ${theme.bgCard} border ${theme.border} p-5 sm:p-6 shadow-sm`}
                >
                  <span className={`text-xs font-semibold uppercase tracking-wider ${theme.accent}`}>
                    {item.date}
                  </span>
                  <h3 className="font-serif-wedding text-xl font-bold mt-1">{item.title}</h3>
                  <p className={`text-sm mt-2 leading-relaxed ${theme.textMuted}`}>
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* EVENTS & MAPS */}
      <section className="py-14 px-4">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-center font-serif-wedding text-3xl sm:text-4xl font-semibold mb-10">
            Thời Gian &amp; Địa Điểm
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {wedding.events.map((evt) => {
              const dt = evt.dateTime ? new Date(evt.dateTime) : null;
              const timeStr =
                dt && !Number.isNaN(dt.getTime())
                  ? dt.toLocaleString('vi-VN', {
                      hour: '2-digit',
                      minute: '2-digit',
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                    })
                  : evt.dateTime;

              return (
                <div
                  key={evt.id}
                  className={`rounded-3xl ${theme.bgCard} border ${theme.border} overflow-hidden shadow-sm flex flex-col`}
                >
                  <div className="p-6 space-y-3 flex-1">
                    <h3 className={`font-serif-wedding text-2xl font-bold ${theme.accent}`}>
                      {evt.title}
                    </h3>
                    <div className="flex items-start gap-2 text-sm">
                      <Calendar className="h-4 w-4 mt-0.5 shrink-0 text-stone-400" />
                      <div>
                        <p className="font-semibold">{timeStr}</p>
                        {evt.lunarDate && (
                          <p className={`text-xs ${theme.textMuted}`}>{evt.lunarDate}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-start gap-2 text-sm">
                      <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-stone-400" />
                      <div>
                        <p className="font-semibold">{evt.venueName}</p>
                        <p className={`text-xs ${theme.textMuted}`}>{evt.address}</p>
                      </div>
                    </div>

                    {evt.mapShareUrl && (
                      <div className="pt-2">
                        <a
                          href={evt.mapShareUrl}
                          target="_blank"
                          rel="noreferrer"
                          className={`inline-flex items-center gap-1.5 rounded-full ${theme.accentBg} ${theme.accentHover} px-4 py-2 text-xs font-semibold text-white transition`}
                        >
                          <Navigation className="h-3.5 w-3.5" />
                          <span>Chỉ đường Google Maps</span>
                        </a>
                      </div>
                    )}
                  </div>

                  {evt.mapEmbedUrl && (
                    <div className="h-56 w-full border-t border-stone-200 bg-stone-100">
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

      {/* GALLERY */}
      {wedding.gallery.length > 0 && (
        <section className={`py-14 px-4 ${theme.bgAccentSoft}`}>
          <div className="max-w-5xl mx-auto">
            <h2 className="text-center font-serif-wedding text-3xl sm:text-4xl font-semibold mb-10">
              Album Hình Cưới
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
              {wedding.gallery.map((url, idx) => (
                <button
                  key={`${url.slice(0, 24)}-${idx}`}
                  type="button"
                  onClick={() => setLightboxIdx(idx)}
                  className="group relative aspect-[3/4] overflow-hidden rounded-2xl bg-stone-200 shadow-sm"
                >
                  <img
                    src={url}
                    alt={`Ảnh cưới ${idx + 1}`}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* GIFT / QR CODE (Tinh tế: ẩn STK & QR, chỉ hiện khi khách bấm chọn) */}
      {(wedding.groom.bankAccount ||
        wedding.bride.bankAccount ||
        wedding.groom.qrUrl ||
        wedding.bride.qrUrl) && (
        <section className="py-14 px-4">
          <div className="max-w-2xl mx-auto">
            <div
              className={`rounded-3xl ${theme.bgCard} border ${theme.border} p-8 sm:p-10 text-center shadow-sm space-y-5`}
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
                  className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full ${theme.accentBg} ${theme.accentHover} px-6 py-3 text-sm font-medium text-white shadow-sm transition`}
                >
                  <Heart className="h-4 w-4" />
                  <span>Mừng Chú Rể ({wedding.groom.shortName})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGiftModalRole('bride')}
                  className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full border ${theme.border} bg-white px-6 py-3 text-sm font-medium ${theme.accent} hover:bg-stone-50 shadow-sm transition`}
                >
                  <Heart className="h-4 w-4" />
                  <span>Mừng Cô Dâu ({wedding.bride.shortName})</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* RSVP & GUESTBOOK */}
      <section className={`py-14 px-4 ${theme.bgAccentSoft}`}>
        <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">
          <form
            onSubmit={handleRsvpSubmit}
            className={`rounded-3xl ${theme.bgCard} border ${theme.border} p-6 sm:p-8 shadow-sm space-y-4`}
          >
            <h2 className="font-serif-wedding text-2xl sm:text-3xl font-semibold">
              Xác Nhận Tham Dự &amp; Lời Chúc
            </h2>
            <input
              required
              placeholder="Tên của bạn *"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-rose-500"
            />
            <input
              placeholder="Số điện thoại (không bắt buộc)"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-rose-500"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={attending}
                onChange={(e) => setAttending(e.target.value as 'yes' | 'no' | 'maybe')}
                className="rounded-xl border border-stone-300 px-3 py-2.5 text-sm bg-white"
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
                className="rounded-xl border border-stone-300 px-3 py-2.5 text-sm disabled:bg-stone-100"
              />
            </div>

            {wedding.events.length > 0 && (
              <select
                value={eventChoice}
                onChange={(e) => setEventChoice(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm bg-white"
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
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-rose-500"
            />

            <button
              type="submit"
              disabled={submitting}
              className={`w-full inline-flex items-center justify-center gap-2 rounded-xl ${theme.accentBg} ${theme.accentHover} px-4 py-3 text-sm font-semibold text-white transition disabled:opacity-50`}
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
            <h3 className="font-serif-wedding text-2xl font-semibold">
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
                      className={`rounded-2xl ${theme.bgCard} border ${theme.border} p-4 shadow-sm`}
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

      {/* FOOTER */}
      <footer className="py-8 text-center text-xs text-stone-500">
        <p className="font-script text-2xl text-stone-700">
          Thank You! — {wedding.groom.shortName} &amp; {wedding.bride.shortName}
        </p>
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
              className="relative w-full max-w-sm rounded-3xl bg-white p-6 sm:p-7 shadow-2xl border border-stone-100 text-center space-y-5"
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

              {/* Switch tab Chú rể / Cô dâu */}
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
                <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-3 inline-block">
                  <img
                    src={qrSrc}
                    alt={`QR ${person.fullName}`}
                    className="h-52 w-52 mx-auto rounded-xl object-contain bg-white"
                  />
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-stone-200 py-10 text-xs text-stone-400">
                  Chưa cập nhật ảnh mã QR
                </div>
              )}

              <div className="rounded-2xl bg-stone-50 border border-stone-200/80 p-3.5 text-sm space-y-1">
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

      {/* LIGHTBOX */}
      {lightboxIdx !== null && wedding.gallery[lightboxIdx] && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            className="absolute top-4 right-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
          >
            <X className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIdx((lightboxIdx - 1 + wedding.gallery.length) % wedding.gallery.length);
            }}
            className="absolute left-3 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <img
            src={wedding.gallery[lightboxIdx]}
            alt=""
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] max-w-[90vw] rounded-xl object-contain"
          />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIdx((lightboxIdx + 1) % wedding.gallery.length);
            }}
            className="absolute right-3 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </div>
      )}
    </div>
  );
};
