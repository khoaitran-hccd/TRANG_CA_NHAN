import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  Copy,
  Download,
  ExternalLink,
  Heart,
  Loader2,
  LogOut,
  MessageSquareHeart,
  Pencil,
  Plus,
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

export const AdminPage: React.FC = () => {
  const [authChecked, setAuthChecked] = useState(!isSupabaseConfigured);
  const [authenticated, setAuthenticated] = useState(!isSupabaseConfigured);

  const [tab, setTab] = useState<AdminTab>('guests');
  const [guests, setGuests] = useState<GuestInvite[]>([]);
  const [visits, setVisits] = useState<GuestVisit[]>([]);
  const [rsvps, setRsvps] = useState<RsvpEntry[]>([]);
  const [loading, setLoading] = useState(true);

  // Guest Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [relationship, setRelationship] = useState<RelationshipType>('ban_be');
  const [customMessage, setCustomMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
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
    try {
      const [g, v, r] = await Promise.all([listGuests(), listVisits(), listAllRsvps()]);
      setGuests(g);
      setVisits(v);
      setRsvps(r);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authenticated) loadAll();
  }, [authenticated]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setSlug('');
    setRelationship('ban_be');
    setCustomMessage('');
  };

  const handleEditGuest = (g: GuestInvite) => {
    setEditingId(g.id);
    setName(g.name);
    setSlug(g.slug);
    setRelationship(g.relationship);
    setCustomMessage(g.customMessage || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const finalSlug = slugify(slug || name) || `khach-${Date.now()}`;
    setSaving(true);
    try {
      const saved = await saveGuest({
        id: editingId || crypto.randomUUID(),
        slug: finalSlug,
        name: name.trim(),
        relationship,
        customMessage: customMessage.trim(),
      });
      setGuests((prev) => {
        const exists = prev.some((x) => x.id === saved.id);
        return exists ? prev.map((x) => (x.id === saved.id ? saved : x)) : [saved, ...prev];
      });
      resetForm();
      showToast(editingId ? 'Đã cập nhật khách mời!' : 'Đã tạo link mời mới!');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyLink = (guestSlug: string, id: string) => {
    const url = `${window.location.origin}/?to=${encodeURIComponent(guestSlug)}`;
    navigator.clipboard.writeText(url);
    setCopiedId(id);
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
            <h1 className="font-bold text-[#7f1d1d]">Quản Lý Thiệp &amp; Khách Mời</h1>
            <p className="text-xs text-stone-500">
              {isSupabaseConfigured
                ? 'Đã kết nối Supabase Online'
                : 'Chế độ Demo Local (chưa cấu hình .env Supabase)'}
            </p>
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
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#991b1b] px-4 py-3 text-sm font-medium text-white shadow-lg">
          {toast}
        </div>
      )}

      <main className="max-w-6xl mx-auto p-4 lg:p-8 space-y-6">
        {/* Tổng quan nhanh */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="rounded-2xl bg-white border border-[#d4af37]/50 p-4 shadow-xs">
            <p className="text-xs text-stone-500">Link khách mời đã tạo</p>
            <p className="text-2xl font-bold text-[#7f1d1d] mt-1">{guests.length}</p>
          </div>
          <div className="rounded-2xl bg-white border border-[#d4af37]/50 p-4 shadow-xs">
            <p className="text-xs text-stone-500">Số người truy cập (Unique)</p>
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
              {globalStats.totalRsvps} ({globalStats.totalWishes} lời chúc)
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'guests', label: 'Khách mời & Link riêng', icon: Users },
            { id: 'analytics', label: 'Thống kê truy cập', icon: BarChart3 },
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
            {/* TAB 1: KHÁCH MỜI */}
            {tab === 'guests' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Form Tạo/Sửa */}
                <form
                  onSubmit={handleSaveGuest}
                  className="lg:col-span-5 rounded-3xl bg-white border border-[#d4af37]/60 p-6 shadow-sm space-y-4 h-fit"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-bold text-lg text-[#7f1d1d]">
                      {editingId ? 'Chỉnh sửa khách mời' : 'Tạo link mời cá nhân hóa'}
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
                      Tên hiển thị sau chữ "Gửi ..." *
                    </label>
                    <input
                      required
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (!editingId) setSlug(slugify(e.target.value));
                      }}
                      placeholder="VD: Anh Hùng, Bạn Minh, Cô Chú Tư..."
                      className="w-full rounded-xl border border-[#d4af37]/50 px-3.5 py-2.5 text-sm focus:border-[#991b1b] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-600 mb-1">
                      Mối quan hệ (tự động chọn lời mời phù hợp)
                    </label>
                    <select
                      value={relationship}
                      onChange={(e) => setRelationship(e.target.value as RelationshipType)}
                      className="w-full rounded-xl border border-[#d4af37]/50 px-3.5 py-2.5 text-sm bg-white focus:border-[#991b1b] focus:outline-none"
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
                      Đuôi link riêng (?to=...)
                    </label>
                    <input
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      onBlur={() => setSlug(slugify(slug))}
                      placeholder="anh-hung"
                      className="w-full rounded-xl border border-[#d4af37]/50 px-3.5 py-2 text-sm focus:border-[#991b1b] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-600 mb-1">
                      Lời mời riêng (để trống để tự động theo mối quan hệ)
                    </label>
                    <textarea
                      rows={3}
                      value={customMessage}
                      onChange={(e) => setCustomMessage(e.target.value)}
                      placeholder={getInvitationMessageByRelationship(relationship)}
                      className="w-full rounded-xl border border-[#d4af37]/50 px-3.5 py-2 text-xs leading-relaxed focus:border-[#991b1b] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#991b1b] px-5 py-3 text-sm font-semibold text-white hover:bg-[#7f1d1d] disabled:opacity-50"
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                    <span>{editingId ? 'Lưu cập nhật' : 'Tạo Link Mời'}</span>
                  </button>
                </form>

                {/* Danh sách khách mời */}
                <div className="lg:col-span-7 space-y-3">
                  {guests.length === 0 ? (
                    <div className="rounded-3xl bg-white border border-[#d4af37]/50 p-10 text-center text-sm text-stone-500">
                      Chưa có khách mời nào. Tạo khách mời đầu tiên ở khung bên trái!
                    </div>
                  ) : (
                    guests.map((g) => {
                      const stats = visitStatsBySlug.get(g.slug);
                      return (
                        <div
                          key={g.id}
                          className="rounded-2xl bg-white border border-[#d4af37]/50 p-4 shadow-xs space-y-2.5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-stone-900">Gửi {g.name}</span>
                                <span className="rounded-full bg-[#f4ece2] px-2.5 py-0.5 text-[11px] font-semibold text-[#7f1d1d]">
                                  {RELATIONSHIP_LABELS[g.relationship]}
                                </span>
                              </div>
                              <p className="text-xs text-stone-500 mt-0.5">
                                Link: <code className="text-[#991b1b]">/?to={g.slug}</code>
                              </p>
                            </div>

                            <div className="text-right text-xs text-stone-500">
                              <p>
                                <strong className="text-[#7f1d1d]">{stats?.total || 0}</strong> lượt mở (
                                {stats?.uniqueVisitors.size || 0} người)
                              </p>
                              {stats?.lastVisit && (
                                <p className="text-[11px]">
                                  Gần nhất: {new Date(stats.lastVisit).toLocaleString('vi-VN')}
                                </p>
                              )}
                            </div>
                          </div>

                          <p className="text-xs text-stone-600 line-clamp-2">
                            {g.customMessage || getInvitationMessageByRelationship(g.relationship)}
                          </p>

                          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-stone-100">
                            <button
                              type="button"
                              onClick={() => handleCopyLink(g.slug, g.id)}
                              className="inline-flex items-center gap-1 rounded-full bg-[#f4ece2] px-3 py-1 text-xs font-semibold text-[#7f1d1d] hover:bg-[#eadbcc]"
                            >
                              {copiedId === g.id ? (
                                <Check className="h-3.5 w-3.5 text-emerald-700" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                              <span>{copiedId === g.id ? 'Đã copy link' : 'Copy Link'}</span>
                            </button>
                            <a
                              href={`/?to=${encodeURIComponent(g.slug)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-full border border-stone-200 px-3 py-1 text-xs text-stone-700 hover:bg-stone-50"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              <span>Mở xem</span>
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
                                if (!confirm(`Xóa khách mời "${g.name}"?`)) return;
                                await deleteGuest(g.id);
                                setGuests((prev) => prev.filter((x) => x.id !== g.id));
                              }}
                              className="ml-auto rounded-full p-1.5 text-stone-400 hover:text-red-600"
                              title="Xóa"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })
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
                                <span className="text-xs text-stone-400">({s})</span>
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
                            await deleteRsvp(r.id);
                            setRsvps((prev) => prev.filter((x) => x.id !== r.id));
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
