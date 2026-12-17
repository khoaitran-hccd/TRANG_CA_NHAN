import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  Check,
  Copy,
  Download,
  ExternalLink,
  Heart,
  Link2,
  Loader2,
  LogOut,
  MessageSquareHeart,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { AdminLogin } from '../components/admin/AdminLogin';
import {
  getInvitationMessageByRelationship,
  RELATIONSHIP_LABELS,
} from '../data/presets';
import { slugify } from '../lib/imageUtils';
import {
  deleteGuest,
  deleteRsvp,
  listAllRsvps,
  listGuests,
  listVisits,
  saveGuest,
} from '../lib/storage';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { GuestInvite, GuestVisit, RelationshipType, RsvpEntry } from '../types/wedding';

type AdminTab = 'guests' | 'analytics' | 'rsvps';

function formatError(err: unknown, fallback: string): string {
  if (err instanceof Error) return err.message;
  if (err && typeof err === 'object' && 'message' in err) {
    return String((err as { message: unknown }).message);
  }
  return fallback;
}

export const AdminPage: React.FC = () => {
  const [authChecked, setAuthChecked] = useState(!isSupabaseConfigured);
  const [authenticated, setAuthenticated] = useState(!isSupabaseConfigured);

  const [tab, setTab] = useState<AdminTab>('guests');
  const [guests, setGuests] = useState<GuestInvite[]>([]);
  const [visits, setVisits] = useState<GuestVisit[]>([]);
  const [rsvps, setRsvps] = useState<RsvpEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Guest Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [relationship, setRelationship] = useState<RelationshipType>('ban_be');
  const [autoMessage, setAutoMessage] = useState(true);
  const [customMessage, setCustomMessage] = useState('');
  const [saving, setSaving] = useState(false);

  // Search & Feedback
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGuestId, setSelectedGuestId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; type: 'ok' | 'err' } | null>(null);

  const showToast = (text: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setAuthenticated(Boolean(data.session));
      setAuthChecked(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthenticated(Boolean(session));
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [g, v, r] = await Promise.all([listGuests(), listVisits(), listAllRsvps()]);
      setGuests(g);
      setVisits(v);
      setRsvps(r);
    } catch (err) {
      setErrorMsg(formatError(err, 'Không tải được dữ liệu từ Supabase'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authenticated) loadAll();
  }, [authenticated]);

  const generatedMessage = useMemo(() => {
    if (!name.trim()) return '';
    return getInvitationMessageByRelationship(relationship, name);
  }, [name, relationship]);

  const activeMessage = autoMessage ? generatedMessage : customMessage;

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setSlug('');
    setRelationship('ban_be');
    setAutoMessage(true);
    setCustomMessage('');
  };

  const handleEditGuest = (g: GuestInvite) => {
    setEditingId(g.id);
    setName(g.name);
    setSlug(g.slug);
    setRelationship(g.relationship);
    const hasCustom = Boolean(g.customMessage && g.customMessage.trim());
    setAutoMessage(!hasCustom);
    setCustomMessage(g.customMessage || '');
    setTab('guests');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Vui lòng nhập tên người nhận!', 'err');
      return;
    }
    const finalSlug = slugify(slug || name) || `khach-${Date.now()}`;
    setSaving(true);
    setErrorMsg(null);
    try {
      const saved = await saveGuest({
        id: editingId || crypto.randomUUID(),
        slug: finalSlug,
        name: name.trim(),
        relationship,
        customMessage: autoMessage ? '' : customMessage.trim(),
      });
      setGuests((prev) => {
        const exists = prev.some((x) => x.id === saved.id);
        return exists ? prev.map((x) => (x.id === saved.id ? saved : x)) : [saved, ...prev];
      });
      resetForm();
      showToast(editingId ? 'Đã cập nhật link mời!' : 'Đã tạo link mời mới!');
    } catch (err) {
      const msg = formatError(
        err,
        'Lỗi khi lưu khách mời (kiểm tra lại bảng Supabase hoặc trùng đuôi link)'
      );
      setErrorMsg(msg);
      showToast(msg, 'err');
    } finally {
      setSaving(false);
    }
  };

  const buildFullLink = (guestSlug: string) =>
    `${window.location.origin}/?to=${encodeURIComponent(guestSlug)}`;

  const handleCopyLink = (guestSlug: string, id: string) => {
    navigator.clipboard.writeText(buildFullLink(guestSlug));
    setCopiedId(id);
    showToast('Đã copy link mời!');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const visitStatsBySlug = useMemo(() => {
    const map = new Map<
      string,
      { total: number; uniqueVisitors: Set<string>; lastVisit: string; name: string }
    >();
    visits.forEach((v) => {
      const cur = map.get(v.guestSlug) || {
        total: 0,
        uniqueVisitors: new Set<string>(),
        lastVisit: v.visitedAt,
        name: v.guestName,
      };
      cur.total += 1;
      cur.uniqueVisitors.add(v.visitorId);
      if (new Date(v.visitedAt) > new Date(cur.lastVisit)) {
        cur.lastVisit = v.visitedAt;
      }
      map.set(v.guestSlug, cur);
    });
    return map;
  }, [visits]);

  const filteredGuests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return guests;
    return guests.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.slug.toLowerCase().includes(q) ||
        RELATIONSHIP_LABELS[g.relationship].toLowerCase().includes(q)
    );
  }, [guests, searchQuery]);

  const selectedGuest = useMemo(
    () => guests.find((g) => g.id === selectedGuestId) || null,
    [guests, selectedGuestId]
  );

  const globalStats = useMemo(() => {
    const uniqueAll = new Set(visits.map((v) => v.visitorId)).size;
    return {
      totalVisits: visits.length,
      uniqueVisitors: uniqueAll,
      totalWishes: rsvps.filter((r) => r.wish).length,
      totalRsvps: rsvps.length,
    };
  }, [visits, rsvps]);

  const exportRsvpCsv = () => {
    const headers = ['Tên khách', 'Link nguồn', 'Tham dự', 'Sự kiện', 'Lời chúc', 'Thời gian'];
    const rows = rsvps.map((r) => [
      r.guestName,
      r.guestSlug || 'Chung',
      r.attending === 'yes' ? 'Tham dự' : r.attending === 'no' ? 'Không đến' : 'Chưa chắc',
      r.eventChoice,
      r.wish.replace(/\n/g, ' '),
      new Date(r.createdAt).toLocaleString('vi-VN'),
    ]);
    const csv =
      '\uFEFF' +
      [headers, ...rows]
        .map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
        .join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = 'loi-chuc-va-xac-nhan.csv';
    a.click();
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#faf6f0]">
        <Loader2 className="h-8 w-8 animate-spin text-[#991b1b]" />
      </div>
    );
  }

  if (!authenticated) {
    return <AdminLogin onSuccess={() => setAuthenticated(true)} />;
  }

  return (
    <div className="min-h-screen bg-[#faf6f0] text-stone-800">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#d4af37]/40 px-4 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-[#991b1b] text-[#fde68a] flex items-center justify-center border border-[#d4af37]">
            <Heart className="h-5 w-5 fill-[#fde68a]" />
          </div>
          <div>
            <h1 className="font-bold text-[#7f1d1d]">Quản Lý Link Mời &amp; Khách Mời</h1>
            <div className="flex items-center gap-1.5 text-xs text-stone-500">
              <span
                className={`inline-block h-2 w-2 rounded-full ${
                  isSupabaseConfigured ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              <span>
                {isSupabaseConfigured
                  ? 'Đã kết nối Supabase Online'
                  : 'Chế độ Demo Local (lưu trên trình duyệt hiện tại)'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/60 px-3.5 py-1.5 text-xs font-semibold text-[#7f1d1d] hover:bg-[#f4ece2]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Xem thiệp chung</span>
          </a>
          {isSupabaseConfigured && supabase && (
            <button
              type="button"
              onClick={() => supabase?.auth.signOut()}
              className="inline-flex items-center gap-1 rounded-full border border-stone-300 px-3 py-1.5 text-xs text-stone-600 hover:bg-stone-100"
              title="Đăng xuất"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Đăng xuất</span>
            </button>
          )}
        </div>
      </header>

      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${
            toast.type === 'ok' ? 'bg-emerald-700' : 'bg-red-600'
          }`}
        >
          {toast.text}
        </div>
      )}

      <main className="max-w-6xl mx-auto p-4 lg:p-8 space-y-6">
        {errorMsg && (
          <div className="rounded-2xl bg-red-50 border border-red-200 p-4 flex items-start gap-3 text-sm text-red-800">
            <AlertCircle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold">Có lỗi kết nối dữ liệu:</p>
              <p className="text-xs mt-0.5">{errorMsg}</p>
            </div>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="text-xs underline"
            >
              Đóng
            </button>
          </div>
        )}

        {/* Tổng quan nhanh */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="rounded-2xl bg-white border border-[#d4af37]/50 p-4 shadow-xs">
            <p className="text-xs text-stone-500">Link đã tạo</p>
            <p className="text-2xl font-bold text-[#7f1d1d] mt-1">{guests.length}</p>
          </div>
          <div className="rounded-2xl bg-white border border-[#d4af37]/50 p-4 shadow-xs">
            <p className="text-xs text-stone-500">Số người truy cập</p>
            <p className="text-2xl font-bold text-[#7f1d1d] mt-1">
              {globalStats.uniqueVisitors}
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-[#d4af37]/50 p-4 shadow-xs">
            <p className="text-xs text-stone-500">Tổng lượt mở link</p>
            <p className="text-2xl font-bold text-[#7f1d1d] mt-1">{globalStats.totalVisits}</p>
          </div>
          <div className="rounded-2xl bg-white border border-[#d4af37]/50 p-4 shadow-xs">
            <p className="text-xs text-stone-500">Xác nhận &amp; Lời chúc</p>
            <p className="text-2xl font-bold text-[#7f1d1d] mt-1">
              {globalStats.totalRsvps}{' '}
              <span className="text-xs font-normal text-stone-500">
                ({globalStats.totalWishes} lời chúc)
              </span>
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'guests', label: `Quản lý Link mời (${guests.length})`, icon: Users },
            { id: 'analytics', label: `Thống kê truy cập (${visits.length})`, icon: BarChart3 },
            { id: 'rsvps', label: `Lời chúc & Xác nhận (${rsvps.length})`, icon: MessageSquareHeart },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as AdminTab)}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-[#991b1b] text-[#fde68a] shadow-md'
                    : 'bg-white border border-[#d4af37]/50 text-stone-700 hover:bg-[#f4ece2]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="py-12 flex justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-[#991b1b]" />
          </div>
        ) : (
          <>
            {/* TAB 1: QUẢN LÝ LINK MỜI */}
            {tab === 'guests' && selectedGuest ? (
              (() => {
                const stats = visitStatsBySlug.get(selectedGuest.slug);
                const guestVisits = visits.filter((v) => v.guestSlug === selectedGuest.slug);
                const guestRsvps = rsvps.filter((r) => r.guestSlug === selectedGuest.slug);
                const fullLink = buildFullLink(selectedGuest.slug);
                const displayMsg =
                  selectedGuest.customMessage ||
                  getInvitationMessageByRelationship(selectedGuest.relationship, selectedGuest.name);

                return (
                  <div className="space-y-5">
                    <button
                      type="button"
                      onClick={() => setSelectedGuestId(null)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#d4af37]/60 px-4 py-2 text-xs font-semibold text-[#7f1d1d] hover:bg-[#f4ece2]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Quay lại danh sách link</span>
                    </button>

                    <div className="rounded-3xl bg-white border-2 border-[#d4af37]/60 p-6 shadow-sm space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-xl font-bold text-[#7f1d1d]">
                              Gửi {selectedGuest.name}
                            </h2>
                            <span className="rounded-full bg-[#f4ece2] px-3 py-0.5 text-xs font-semibold text-[#7f1d1d]">
                              {RELATIONSHIP_LABELS[selectedGuest.relationship]}
                            </span>
                          </div>
                          <p className="text-xs text-stone-500 mt-1">
                            Tiêu đề chia sẻ Zalo/Messenger:{' '}
                            <strong className="text-stone-700">
                              Thiệp Mời Cưới — Gửi {selectedGuest.name}
                            </strong>
                          </p>
                        </div>

                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedGuestId(null);
                              handleEditGuest(selectedGuest);
                            }}
                            className="inline-flex items-center gap-1 rounded-full border border-[#d4af37]/60 px-3.5 py-1.5 text-xs font-semibold text-[#7f1d1d] hover:bg-[#f4ece2]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Chỉnh sửa</span>
                          </button>
                          <a
                            href={fullLink}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-full bg-[#991b1b] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#7f1d1d]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>Mở thiệp</span>
                          </a>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 rounded-xl bg-[#faf6f0] border border-[#d4af37]/40 px-3.5 py-2.5">
                        <span className="text-xs text-stone-700 truncate font-mono">{fullLink}</span>
                        <button
                          type="button"
                          onClick={() => handleCopyLink(selectedGuest.slug, selectedGuest.id)}
                          className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#991b1b] px-3 py-1 text-xs font-semibold text-white"
                        >
                          {copiedId === selectedGuest.id ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span>{copiedId === selectedGuest.id ? 'Đã copy' : 'Copy Link'}</span>
                        </button>
                      </div>

                      <div className="rounded-2xl bg-[#faf6f0] border border-[#d4af37]/40 p-4 text-sm text-stone-700 leading-relaxed">
                        <p className="text-xs font-semibold text-[#991b1b] mb-1">Lời mời hiển thị:</p>
                        <p>{displayMsg}</p>
                      </div>

                      <div className="grid grid-cols-3 gap-3 pt-1">
                        <div className="rounded-2xl bg-[#faf6f0] p-3 text-center">
                          <p className="text-[11px] text-stone-500">Số người mở</p>
                          <p className="text-xl font-bold text-[#7f1d1d]">
                            {stats?.uniqueVisitors.size || 0}
                          </p>
                        </div>
                        <div className="rounded-2xl bg-[#faf6f0] p-3 text-center">
                          <p className="text-[11px] text-stone-500">Tổng lượt mở</p>
                          <p className="text-xl font-bold text-[#7f1d1d]">{stats?.total || 0}</p>
                        </div>
                        <div className="rounded-2xl bg-[#faf6f0] p-3 text-center">
                          <p className="text-[11px] text-stone-500">Phản hồi / Lời chúc</p>
                          <p className="text-xl font-bold text-[#7f1d1d]">{guestRsvps.length}</p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div className="rounded-3xl bg-white border border-[#d4af37]/50 p-5 space-y-3">
                        <h3 className="font-bold text-sm text-[#7f1d1d]">
                          Lịch sử truy cập ({guestVisits.length})
                        </h3>
                        {guestVisits.length === 0 ? (
                          <p className="text-xs text-stone-400">Chưa có ai mở link này.</p>
                        ) : (
                          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                            {guestVisits.map((v) => (
                              <div
                                key={v.id}
                                className="flex items-center justify-between rounded-xl bg-[#faf6f0] px-3 py-2 text-xs"
                              >
                                <span className="font-medium text-stone-700">{v.deviceInfo}</span>
                                <span className="text-stone-500">
                                  {new Date(v.visitedAt).toLocaleString('vi-VN')}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="rounded-3xl bg-white border border-[#d4af37]/50 p-5 space-y-3">
                        <h3 className="font-bold text-sm text-[#7f1d1d]">
                          Lời chúc &amp; Xác nhận từ link này ({guestRsvps.length})
                        </h3>
                        {guestRsvps.length === 0 ? (
                          <p className="text-xs text-stone-400">Chưa có phản hồi nào từ link này.</p>
                        ) : (
                          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                            {guestRsvps.map((r) => (
                              <div
                                key={r.id}
                                className="rounded-xl bg-[#faf6f0] p-3 text-xs space-y-1"
                              >
                                <div className="flex items-center justify-between">
                                  <strong className="text-stone-800">{r.guestName}</strong>
                                  <span className="text-[11px] text-[#7f1d1d] font-semibold">
                                    {r.attending === 'yes'
                                      ? 'Sẽ tham dự'
                                      : r.attending === 'no'
                                      ? 'Không đến'
                                      : 'Chưa chắc'}
                                  </span>
                                </div>
                                {r.wish && <p className="text-stone-700">“{r.wish}”</p>}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()
            ) : tab === 'guests' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Form Tạo/Sửa */}
                <form
                  onSubmit={handleSaveGuest}
                  className="lg:col-span-5 rounded-3xl bg-white border-2 border-[#d4af37]/60 p-6 shadow-sm space-y-4 h-fit"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-bold text-lg text-[#7f1d1d]">
                      {editingId ? 'Chỉnh sửa khách mời' : 'Tạo link mời mới'}
                    </h2>
                    {editingId && (
                      <button
                        type="button"
                        onClick={resetForm}
                        className="text-xs text-stone-500 hover:underline"
                      >
                        Hủy sửa
                      </button>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-600 mb-1">
                      1. Tên người nhận (hiển thị sau chữ "Gửi ...") *
                    </label>
                    <input
                      required
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (!editingId) setSlug(slugify(e.target.value));
                      }}
                      placeholder="VD: Anh Hùng, Bạn Minh, Cô Chú Tư..."
                      className="w-full rounded-xl border border-[#d4af37]/60 px-3.5 py-2.5 text-sm focus:border-[#991b1b] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-600 mb-1">
                      2. Mối quan hệ
                    </label>
                    <select
                      value={relationship}
                      onChange={(e) => setRelationship(e.target.value as RelationshipType)}
                      className="w-full rounded-xl border border-[#d4af37]/60 px-3.5 py-2.5 text-sm bg-white focus:border-[#991b1b] focus:outline-none"
                    >
                      {(Object.keys(RELATIONSHIP_LABELS) as RelationshipType[]).map((key) => (
                        <option key={key} value={key}>
                          {RELATIONSHIP_LABELS[key]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-600 mb-1">
                      3. Đuôi link riêng (?to=...)
                    </label>
                    <input
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      onBlur={() => setSlug(slugify(slug))}
                      placeholder="tu-dong-tao-theo-ten"
                      className="w-full rounded-xl border border-[#d4af37]/60 px-3.5 py-2 text-sm focus:border-[#991b1b] focus:outline-none"
                    />
                  </div>

                  {/* Công tắc tự động sinh lời mời */}
                  <div className="rounded-2xl bg-[#faf6f0] border border-[#d4af37]/50 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#7f1d1d]">
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Tự động tạo lời mời</span>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={autoMessage}
                        onClick={() => {
                          const next = !autoMessage;
                          setAutoMessage(next);
                          if (!next && !customMessage) {
                            setCustomMessage(getInvitationMessageByRelationship(relationship, name));
                          }
                        }}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                          autoMessage ? 'bg-[#991b1b]' : 'bg-stone-300'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                            autoMessage ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>

                    {autoMessage ? (
                      <div className="rounded-xl bg-white border border-[#d4af37]/40 p-3 text-xs text-stone-700 leading-relaxed">
                        {name.trim() ? (
                          <>
                            <p className="font-semibold text-[#991b1b] mb-1">Gửi {name.trim()}</p>
                            <p>{generatedMessage}</p>
                          </>
                        ) : (
                          <p className="italic text-stone-400">
                            Nhập tên người nhận và chọn mối quan hệ, lời mời sẽ tự động sinh tại đây...
                          </p>
                        )}
                      </div>
                    ) : (
                      <textarea
                        rows={4}
                        value={customMessage}
                        onChange={(e) => setCustomMessage(e.target.value)}
                        placeholder="Nhập lời mời riêng cho khách này..."
                        className="w-full rounded-xl border border-[#d4af37]/60 bg-white px-3 py-2 text-xs leading-relaxed focus:border-[#991b1b] focus:outline-none"
                      />
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#991b1b] px-5 py-3 text-sm font-semibold text-white hover:bg-[#7f1d1d] disabled:opacity-50 shadow-md"
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                    <span>{editingId ? 'Lưu cập nhật' : 'Tạo Link Mời'}</span>
                  </button>
                </form>

                {/* Danh sách link mời: rõ ràng link nào gửi cho ai */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="relative">
                    <Search className="h-4 w-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Tìm nhanh theo tên khách, mối quan hệ hoặc đuôi link..."
                      className="w-full rounded-full bg-white border border-[#d4af37]/50 pl-10 pr-4 py-2.5 text-sm focus:border-[#991b1b] focus:outline-none"
                    />
                  </div>

                  {filteredGuests.length === 0 ? (
                    <div className="rounded-3xl bg-white border border-[#d4af37]/50 p-10 text-center text-sm text-stone-500">
                      {guests.length === 0
                        ? 'Chưa có link mời nào. Hãy nhập tên ở khung bên trái rồi bấm "Tạo Link Mời".'
                        : 'Không tìm thấy khách mời phù hợp.'}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredGuests.map((g) => {
                        const stats = visitStatsBySlug.get(g.slug);
                        const fullLink = buildFullLink(g.slug);
                        const displayMsg =
                          g.customMessage || getInvitationMessageByRelationship(g.relationship, g.name);

                        return (
                          <div
                            key={g.id}
                            onClick={() => setSelectedGuestId(g.id)}
                            className="cursor-pointer rounded-2xl bg-white border border-[#d4af37]/60 p-4 shadow-xs space-y-3 hover:border-[#991b1b] transition"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-bold text-base text-[#7f1d1d]">
                                    Gửi {g.name}
                                  </span>
                                  <span className="rounded-full bg-[#f4ece2] px-2.5 py-0.5 text-[11px] font-semibold text-[#7f1d1d]">
                                    {RELATIONSHIP_LABELS[g.relationship]}
                                  </span>
                                </div>
                              </div>

                              <div className="text-right text-xs">
                                {stats ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 px-2.5 py-0.5 font-semibold">
                                    Đã mở {stats.total} lần ({stats.uniqueVisitors.size} người)
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center rounded-full bg-stone-100 text-stone-500 px-2.5 py-0.5">
                                    Chưa mở
                                  </span>
                                )}
                                {stats?.lastVisit && (
                                  <p className="text-[11px] text-stone-400 mt-1">
                                    Gần nhất: {new Date(stats.lastVisit).toLocaleString('vi-VN')}
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Thanh hiển thị Link gửi ai */}
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="flex items-center justify-between gap-2 rounded-xl bg-[#faf6f0] border border-[#d4af37]/40 px-3 py-2"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <Link2 className="h-3.5 w-3.5 text-[#991b1b] shrink-0" />
                                <span className="text-xs text-stone-700 truncate font-mono">
                                  {fullLink}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleCopyLink(g.slug, g.id)}
                                className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#991b1b] px-3 py-1 text-xs font-semibold text-white hover:bg-[#7f1d1d]"
                              >
                                {copiedId === g.id ? (
                                  <Check className="h-3.5 w-3.5" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                                <span>{copiedId === g.id ? 'Đã copy' : 'Copy'}</span>
                              </button>
                            </div>

                            <p className="text-xs text-stone-600 line-clamp-2 leading-relaxed">
                              {displayMsg}
                            </p>

                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="flex flex-wrap items-center gap-2 pt-1 border-t border-stone-100"
                            >
                              <a
                                href={`/?to=${encodeURIComponent(g.slug)}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-full border border-stone-200 px-3 py-1 text-xs text-stone-700 hover:bg-stone-50"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                <span>Mở xem thử</span>
                              </a>
                              <button
                                type="button"
                                onClick={() => handleEditGuest(g)}
                                className="inline-flex items-center gap-1 rounded-full border border-stone-200 px-3 py-1 text-xs text-stone-700 hover:bg-stone-50"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                <span>Sửa</span>
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  if (!confirm(`Xóa link mời của "${g.name}"?`)) return;
                                  try {
                                    await deleteGuest(g.id);
                                    setGuests((prev) => prev.filter((x) => x.id !== g.id));
                                    showToast('Đã xóa link mời');
                                  } catch (err) {
                                    showToast(
                                      err instanceof Error ? err.message : 'Lỗi xóa khách mời',
                                      'err'
                                    );
                                  }
                                }}
                                className="ml-auto rounded-full p-1.5 text-stone-400 hover:text-red-600"
                                title="Xóa"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: THỐNG KÊ TRUY CẬP */}
            {tab === 'analytics' && (
              <div className="space-y-6">
                <div className="rounded-3xl bg-white border border-[#d4af37]/50 p-6 shadow-xs space-y-4">
                  <h2 className="font-bold text-lg text-[#7f1d1d]">
                    Tần suất truy cập theo từng link
                  </h2>
                  {visitStatsBySlug.size === 0 ? (
                    <p className="text-sm text-stone-500">Chưa có lượt truy cập nào được ghi nhận.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="text-xs uppercase text-stone-500 border-b border-stone-200">
                          <tr>
                            <th className="py-2 pr-4">Người nhận / Link</th>
                            <th className="py-2 px-4">Số người (Unique)</th>
                            <th className="py-2 px-4">Tổng lượt mở (Tần suất)</th>
                            <th className="py-2 pl-4">Truy cập gần nhất</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100">
                          {Array.from(visitStatsBySlug.entries()).map(([s, info]) => (
                            <tr key={s}>
                              <td className="py-2.5 pr-4">
                                <span className="font-semibold text-stone-800">{info.name}</span>{' '}
                                <span className="text-xs text-stone-400">(/?to={s})</span>
                              </td>
                              <td className="py-2.5 px-4 font-semibold text-[#7f1d1d]">
                                {info.uniqueVisitors.size}
                              </td>
                              <td className="py-2.5 px-4 font-semibold">{info.total} lần</td>
                              <td className="py-2.5 pl-4 text-xs text-stone-500">
                                {new Date(info.lastVisit).toLocaleString('vi-VN')}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="rounded-3xl bg-white border border-[#d4af37]/50 p-6 shadow-xs space-y-4">
                  <h2 className="font-bold text-lg text-[#7f1d1d]">
                    Lịch sử truy cập chi tiết (gần nhất)
                  </h2>
                  <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                    {visits.map((v) => (
                      <div
                        key={v.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#faf6f0] px-4 py-2.5 text-xs"
                      >
                        <div>
                          <strong className="text-stone-800">{v.guestName}</strong>{' '}
                          <span className="text-stone-500">(/?to={v.guestSlug})</span>
                          <span className="ml-2 rounded bg-white px-2 py-0.5 text-[11px] text-stone-600">
                            {v.deviceInfo}
                          </span>
                        </div>
                        <span className="text-stone-500">
                          {new Date(v.visitedAt).toLocaleString('vi-VN')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: LỜI CHÚC & XÁC NHẬN */}
            {tab === 'rsvps' && (
              <div className="rounded-3xl bg-white border border-[#d4af37]/50 p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-bold text-lg text-[#7f1d1d]">
                    Danh sách Lời chúc &amp; Xác nhận tham dự
                  </h2>
                  <button
                    type="button"
                    onClick={exportRsvpCsv}
                    disabled={rsvps.length === 0}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/60 px-4 py-2 text-xs font-semibold text-[#7f1d1d] hover:bg-[#f4ece2] disabled:opacity-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Xuất Excel (CSV)</span>
                  </button>
                </div>

                {rsvps.length === 0 ? (
                  <p className="text-sm text-stone-500 py-8 text-center">
                    Chưa có khách nào gửi xác nhận hoặc lời chúc.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {rsvps.map((r) => (
                      <div
                        key={r.id}
                        className="rounded-2xl border border-[#d4af37]/40 bg-[#faf6f0] p-4 flex items-start justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-stone-900">{r.guestName}</span>
                            {r.guestSlug && (
                              <span className="text-xs text-stone-500">(Link: {r.guestSlug})</span>
                            )}
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                r.attending === 'yes'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : r.attending === 'no'
                                  ? 'bg-red-100 text-red-700'
                                  : 'bg-amber-100 text-amber-700'
                              }`}
                            >
                              {r.attending === 'yes'
                                ? 'Sẽ tham dự'
                                : r.attending === 'no'
                                ? 'Không đến được'
                                : 'Chưa chắc chắn'}
                            </span>
                            {r.eventChoice && (
                              <span className="text-xs text-stone-600">• {r.eventChoice}</span>
                            )}
                          </div>
                          {r.wish && (
                            <p className="text-sm text-stone-800 bg-white rounded-xl p-3 border border-[#d4af37]/30 mt-1.5">
                              “{r.wish}”
                            </p>
                          )}
                          <p className="text-[11px] text-stone-400">
                            {new Date(r.createdAt).toLocaleString('vi-VN')}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await deleteRsvp(r.id);
                              setRsvps((prev) => prev.filter((x) => x.id !== r.id));
                            } catch (err) {
                              showToast(
                                err instanceof Error ? err.message : 'Lỗi xóa lời chúc',
                                'err'
                              );
                            }
                          }}
                          className="text-stone-400 hover:text-red-600 p-1"
                          title="Xóa"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};
