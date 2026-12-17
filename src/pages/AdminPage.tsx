import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  ExternalLink,
  Heart,
  Image as ImageIcon,
  Loader2,
  LogOut,
  MapPin,
  Music,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { AdminLogin } from '../components/admin/AdminLogin';
import { ImageUploader } from '../components/admin/ImageUploader';
import { createDefaultWedding, MUSIC_PRESETS, THEMES } from '../data/presets';
import {
  buildMapEmbedUrl,
  buildMapShareUrl,
  extractIframeSrc,
  slugify,
} from '../lib/imageUtils';
import {
  deleteRsvp,
  deleteWedding,
  listRsvps,
  listWeddings,
  saveWedding,
  uploadAsset,
} from '../lib/storage';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  EffectType,
  EventLocation,
  LoveStoryItem,
  RsvpEntry,
  ThemeId,
  WeddingData,
} from '../types/wedding';

type TabId = 'info' | 'gallery' | 'map' | 'music' | 'story' | 'rsvp';

export const AdminPage: React.FC = () => {
  const [authChecked, setAuthChecked] = useState(!isSupabaseConfigured);
  const [authenticated, setAuthenticated] = useState(!isSupabaseConfigured);

  const [weddings, setWeddings] = useState<WeddingData[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [draft, setDraft] = useState<WeddingData | null>(null);
  const [rsvps, setRsvps] = useState<RsvpEntry[]>([]);

  const [activeTab, setActiveTab] = useState<TabId>('info');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [uploadingMusic, setUploadingMusic] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  const galleryInputRef = useRef<HTMLInputElement>(null);
  const musicInputRef = useRef<HTMLInputElement>(null);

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

  const loadData = async () => {
    setLoading(true);
    try {
      const items = await listWeddings();
      setWeddings(items);
      if (items.length > 0) {
        const current = items.find((w) => w.id === selectedId) || items[0];
        setSelectedId(current.id);
        setDraft(structuredClone(current));
      } else {
        setDraft(null);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không tải được dữ liệu', 'err');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authenticated) {
      loadData();
    }
  }, [authenticated]);

  useEffect(() => {
    if (!draft?.id) return;
    listRsvps(draft.id)
      .then(setRsvps)
      .catch(() => setRsvps([]));
  }, [draft?.id]);

  const handleSelectWedding = (w: WeddingData) => {
    setSelectedId(w.id);
    setDraft(structuredClone(w));
  };

  const handleCreateNew = async () => {
    const suffix = Math.floor(100 + Math.random() * 900);
    const created = createDefaultWedding({
      slug: `cap-doi-${suffix}`,
      groom: {
        ...createDefaultWedding().groom,
        fullName: 'Chú Rể Mới',
        shortName: 'Chú Rể',
      },
      bride: {
        ...createDefaultWedding().bride,
        fullName: 'Cô Dâu Mới',
        shortName: 'Cô Dâu',
      },
    });
    try {
      const saved = await saveWedding(created);
      setWeddings((prev) => [saved, ...prev]);
      setSelectedId(saved.id);
      setDraft(structuredClone(saved));
      showToast('Đã tạo thiệp mới!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi tạo thiệp', 'err');
    }
  };

  const handleDuplicate = async (w: WeddingData) => {
    const suffix = Math.floor(100 + Math.random() * 900);
    const copy: WeddingData = {
      ...structuredClone(w),
      id: crypto.randomUUID(),
      slug: `${w.slug}-${suffix}`,
      updatedAt: new Date().toISOString(),
    };
    try {
      const saved = await saveWedding(copy);
      setWeddings((prev) => [saved, ...prev]);
      setSelectedId(saved.id);
      setDraft(structuredClone(saved));
      showToast('Đã nhân bản thiệp!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi nhân bản', 'err');
    }
  };

  const handleDeleteWedding = async (w: WeddingData) => {
    if (!confirm(`Xóa thiệp của "${w.groom.shortName} & ${w.bride.shortName}"?`)) return;
    try {
      await deleteWedding(w.id);
      const remaining = weddings.filter((item) => item.id !== w.id);
      setWeddings(remaining);
      if (remaining.length > 0) {
        setSelectedId(remaining[0].id);
        setDraft(structuredClone(remaining[0]));
      } else {
        setSelectedId('');
        setDraft(null);
      }
      showToast('Đã xóa thiệp');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi xóa thiệp', 'err');
    }
  };

  const handleSave = async () => {
    if (!draft) return;
    const cleanSlug = slugify(draft.slug) || `thiep-${Date.now()}`;
    const toSave: WeddingData = { ...draft, slug: cleanSlug };
    setSaving(true);
    try {
      const saved = await saveWedding(toSave);
      setDraft(structuredClone(saved));
      setWeddings((prev) => {
        const exists = prev.some((w) => w.id === saved.id);
        return exists ? prev.map((w) => (w.id === saved.id ? saved : w)) : [saved, ...prev];
      });
      showToast('Đã lưu thay đổi thành công!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lưu thất bại', 'err');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyLink = (slug: string) => {
    const url = `${window.location.origin}/${slug}`;
    navigator.clipboard.writeText(url);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(null), 2000);
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length || !draft) return;
    setUploadingGallery(true);
    try {
      const urls = await Promise.all(files.map((f) => uploadAsset(f, `gallery/${draft.slug}`)));
      setDraft({ ...draft, gallery: [...draft.gallery, ...urls] });
      showToast(`Đã tải lên ${urls.length} ảnh`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi tải ảnh', 'err');
    } finally {
      setUploadingGallery(false);
      if (galleryInputRef.current) galleryInputRef.current.value = '';
    }
  };

  const handleMusicUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !draft) return;
    setUploadingMusic(true);
    try {
      const url = await uploadAsset(file, `music/${draft.slug}`);
      setDraft({
        ...draft,
        music: {
          ...draft.music,
          enabled: true,
          title: file.name.replace(/\.[^/.]+$/, ''),
          url,
        },
      });
      showToast('Đã tải lên file nhạc!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi tải nhạc', 'err');
    } finally {
      setUploadingMusic(false);
      if (musicInputRef.current) musicInputRef.current.value = '';
    }
  };

  const moveGalleryItem = (index: number, dir: -1 | 1) => {
    if (!draft) return;
    const next = [...draft.gallery];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setDraft({ ...draft, gallery: next });
  };

  const exportRsvpCsv = () => {
    const headers = ['Khách mời', 'SĐT', 'Tham dự', 'Số người', 'Sự kiện', 'Lời chúc', 'Thời gian'];
    const rows = rsvps.map((r) => [
      r.guestName,
      r.phone || '',
      r.attending === 'yes' ? 'Có' : r.attending === 'no' ? 'Không' : 'Có thể',
      String(r.guestCount),
      r.eventChoice,
      r.wish.replace(/\n/g, ' '),
      new Date(r.createdAt).toLocaleString('vi-VN'),
    ]);
    const csv =
      '\uFEFF' +
      [headers, ...rows]
        .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `khach-moi-${draft?.slug || 'thiep'}.csv`;
    a.click();
  };

  const rsvpStats = useMemo(() => {
    const yes = rsvps.filter((r) => r.attending === 'yes');
    const totalGuests = yes.reduce((sum, r) => sum + (r.guestCount || 1), 0);
    return { totalReplies: rsvps.length, yesCount: yes.length, totalGuests };
  }, [rsvps]);

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-100">
        <Loader2 className="h-8 w-8 animate-spin text-rose-600" />
      </div>
    );
  }

  if (!authenticated) {
    return <AdminLogin onSuccess={() => setAuthenticated(true)} />;
  }

  return (
    <div className="min-h-screen bg-stone-100 text-stone-800 flex flex-col">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-stone-200 px-4 lg:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-rose-700 text-white flex items-center justify-center">
            <Heart className="h-5 w-5 fill-white" />
          </div>
          <div>
            <h1 className="font-bold text-stone-900 leading-tight">Studio Quản Lý Thiệp Cưới</h1>
            <div className="flex items-center gap-2 text-xs text-stone-500">
              <span
                className={`inline-block h-2 w-2 rounded-full ${
                  isSupabaseConfigured ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              <span>
                {isSupabaseConfigured
                  ? 'Đã kết nối Supabase Online'
                  : 'Chế độ Demo Local (chưa cấu hình .env Supabase)'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {draft && (
            <>
              <a
                href={`/${draft.slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
              >
                <ExternalLink className="h-4 w-4" />
                <span className="hidden sm:inline">Xem thiệp</span>
              </a>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                <span>Lưu thay đổi</span>
              </button>
            </>
          )}
          {isSupabaseConfigured && supabase && (
            <button
              type="button"
              onClick={() => supabase?.auth.signOut()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-600 hover:bg-stone-100"
              title="Đăng xuất"
            >
              <LogOut className="h-4 w-4" />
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

      <div className="flex-1 max-w-7xl w-full mx-auto p-4 lg:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sidebar: Danh sách cặp đôi */}
        <aside className="lg:col-span-3 space-y-4">
          <div className="rounded-2xl bg-white p-4 border border-stone-200 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-stone-800">Danh sách cặp đôi</h2>
              <button
                type="button"
                onClick={handleCreateNew}
                className="inline-flex items-center gap-1 rounded-lg bg-stone-900 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-stone-700"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tạo mới</span>
              </button>
            </div>

            {loading ? (
              <div className="py-8 flex justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-stone-400" />
              </div>
            ) : (
              <div className="space-y-2 max-h-[65vh] overflow-y-auto pr-1">
                {weddings.map((w) => {
                  const active = w.id === draft?.id;
                  return (
                    <div
                      key={w.id}
                      onClick={() => handleSelectWedding(w)}
                      className={`cursor-pointer rounded-xl border p-3 transition ${
                        active
                          ? 'border-rose-500 bg-rose-50/70'
                          : 'border-stone-200 hover:bg-stone-50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-stone-900 truncate">
                            {w.groom.shortName} &amp; {w.bride.shortName}
                          </p>
                          <p className="text-xs text-stone-500 truncate">/{w.slug}</p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            w.isPublished
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-stone-200 text-stone-600'
                          }`}
                        >
                          {w.isPublished ? 'Công khai' : 'Nháp'}
                        </span>
                      </div>

                      <div
                        className="mt-2.5 flex items-center gap-1.5 pt-2 border-t border-stone-200/70"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => handleCopyLink(w.slug)}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-stone-600 hover:bg-white"
                          title="Copy link gửi khách"
                        >
                          {copiedSlug === w.slug ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span>{copiedSlug === w.slug ? 'Đã copy' : 'Link'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicate(w)}
                          className="rounded-md px-2 py-1 text-xs text-stone-600 hover:bg-white"
                        >
                          Nhân bản
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteWedding(w)}
                          className="ml-auto rounded-md p-1 text-stone-400 hover:text-red-600 hover:bg-white"
                          title="Xóa"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>

        {/* Main Editor Area */}
        <main className="lg:col-span-9">
          {!draft ? (
            <div className="rounded-2xl bg-white p-12 text-center border border-stone-200">
              <p className="text-stone-500">Chưa có thiệp nào. Hãy bấm "Tạo mới" ở bên trái.</p>
            </div>
          ) : (
            <div className="rounded-2xl bg-white border border-stone-200 shadow-sm overflow-hidden">
              {/* Tabs */}
              <div className="flex overflow-x-auto border-b border-stone-200 bg-stone-50/70 px-3 pt-2 gap-1">
                {[
                  { id: 'info', label: 'Thông tin & Giao diện', icon: Sparkles },
                  { id: 'gallery', label: 'Ảnh & Album', icon: ImageIcon },
                  { id: 'map', label: 'Bản đồ & Địa điểm', icon: MapPin },
                  { id: 'music', label: 'Nhạc nền', icon: Music },
                  { id: 'story', label: 'Câu chuyện & QR', icon: Heart },
                  { id: 'rsvp', label: `Khách mời (${rsvps.length})`, icon: Users },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id as TabId)}
                      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-t-xl px-4 py-2.5 text-sm font-medium transition ${
                        active
                          ? 'bg-white text-rose-700 border-t border-x border-stone-200 -mb-px'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="p-5 lg:p-6">
                {/* TAB 1: INFO & THEME */}
                {activeTab === 'info' && (
                  <div className="space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-stone-700 mb-1">
                          Đường dẫn riêng (Slug)
                        </label>
                        <div className="flex items-center rounded-xl border border-stone-300 overflow-hidden">
                          <span className="bg-stone-100 px-3 py-2 text-xs text-stone-500 border-r border-stone-300">
                            {window.location.origin}/
                          </span>
                          <input
                            type="text"
                            value={draft.slug}
                            onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                            onBlur={() => setDraft({ ...draft, slug: slugify(draft.slug) })}
                            className="flex-1 px-3 py-2 text-sm focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-stone-700 mb-1">
                          Ngày giờ đếm ngược (Countdown)
                        </label>
                        <input
                          type="datetime-local"
                          value={draft.weddingDate.slice(0, 16)}
                          onChange={(e) => setDraft({ ...draft, weddingDate: e.target.value })}
                          className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-6">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={draft.isPublished}
                          onChange={(e) => setDraft({ ...draft, isPublished: e.target.checked })}
                          className="h-4 w-4 rounded text-rose-600"
                        />
                        <span className="text-sm font-medium text-stone-700">
                          Xuất bản công khai (khách có thể xem link)
                        </span>
                      </label>

                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-stone-700">Hiệu ứng rơi:</span>
                        <select
                          value={draft.effect}
                          onChange={(e) =>
                            setDraft({ ...draft, effect: e.target.value as EffectType })
                          }
                          className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                        >
                          <option value="petals">Cánh hoa rơi</option>
                          <option value="hearts">Trái tim bay</option>
                          <option value="none">Không hiệu ứng</option>
                        </select>
                      </div>
                    </div>

                    {/* Theme Selector */}
                    <div>
                      <label className="block text-sm font-medium text-stone-700 mb-2">
                        Chọn mẫu màu sắc thiệp
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {(Object.keys(THEMES) as ThemeId[]).map((tid) => {
                          const t = THEMES[tid];
                          const selected = draft.theme === tid;
                          return (
                            <button
                              key={tid}
                              type="button"
                              onClick={() => setDraft({ ...draft, theme: tid })}
                              className={`text-left rounded-xl border p-3 transition ${
                                selected
                                  ? 'border-rose-600 ring-2 ring-rose-200 bg-rose-50/40'
                                  : 'border-stone-200 hover:border-stone-300'
                              }`}
                            >
                              <div className="flex items-center gap-2 mb-1">
                                <span className={`h-4 w-4 rounded-full ${t.accentBg}`} />
                                <span className="font-semibold text-sm">{t.name}</span>
                              </div>
                              <p className="text-xs text-stone-500">{t.description}</p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <ImageUploader
                      label="Ảnh bìa lớn đầu trang (Hero Banner)"
                      value={draft.heroImageUrl}
                      onChange={(url) => setDraft({ ...draft, heroImageUrl: url })}
                      folder={`hero/${draft.slug}`}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-stone-700 mb-1">
                          Tiêu đề lời mời
                        </label>
                        <input
                          type="text"
                          value={draft.invitationGreeting}
                          onChange={(e) =>
                            setDraft({ ...draft, invitationGreeting: e.target.value })
                          }
                          className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-stone-700 mb-1">
                          Nội dung lời mời
                        </label>
                        <textarea
                          rows={2}
                          value={draft.invitationMessage}
                          onChange={(e) =>
                            setDraft({ ...draft, invitationMessage: e.target.value })
                          }
                          className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                        />
                      </div>
                    </div>

                    {/* Groom & Bride */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-stone-200">
                      {(['groom', 'bride'] as const).map((role) => {
                        const person = draft[role];
                        const label = role === 'groom' ? 'Thông tin Chú Rể' : 'Thông tin Cô Dâu';
                        const updatePerson = (patch: Partial<typeof person>) =>
                          setDraft({ ...draft, [role]: { ...person, ...patch } });

                        return (
                          <div
                            key={role}
                            className="space-y-3 rounded-2xl border border-stone-200 p-4 bg-stone-50/50"
                          >
                            <h3 className="font-semibold text-stone-800">{label}</h3>
                            <ImageUploader
                              label="Ảnh đại diện"
                              value={person.photoUrl}
                              onChange={(url) => updatePerson({ photoUrl: url })}
                              folder={`avatars/${draft.slug}`}
                              aspectClass="aspect-square max-w-[200px]"
                            />
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                placeholder="Họ tên đầy đủ"
                                value={person.fullName}
                                onChange={(e) => updatePerson({ fullName: e.target.value })}
                                className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm bg-white"
                              />
                              <input
                                placeholder="Tên ngắn (VD: Minh)"
                                value={person.shortName}
                                onChange={(e) => updatePerson({ shortName: e.target.value })}
                                className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm bg-white"
                              />
                              <input
                                placeholder="Tên Bố"
                                value={person.fatherName}
                                onChange={(e) => updatePerson({ fatherName: e.target.value })}
                                className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm bg-white"
                              />
                              <input
                                placeholder="Tên Mẹ"
                                value={person.motherName}
                                onChange={(e) => updatePerson({ motherName: e.target.value })}
                                className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm bg-white"
                              />
                            </div>
                            <input
                              placeholder="Địa chỉ gia đình"
                              value={person.familyAddress}
                              onChange={(e) => updatePerson({ familyAddress: e.target.value })}
                              className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm bg-white"
                            />
                            <textarea
                              rows={2}
                              placeholder="Giới thiệu ngắn"
                              value={person.bio}
                              onChange={(e) => updatePerson({ bio: e.target.value })}
                              className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm bg-white"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* TAB 2: GALLERY */}
                {activeTab === 'gallery' && (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-semibold text-stone-800">Album ảnh cưới</h3>
                        <p className="text-xs text-stone-500">
                          Chọn nhiều ảnh cùng lúc để tải lên, tự động nén nhẹ trước khi lưu.
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <input
                          ref={galleryInputRef}
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleGalleryUpload}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={uploadingGallery}
                          onClick={() => galleryInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-50"
                        >
                          {uploadingGallery ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Upload className="h-4 w-4" />
                          )}
                          <span>Tải nhiều ảnh lên</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                      {draft.gallery.map((url, idx) => (
                        <div
                          key={`${url.slice(0, 24)}-${idx}`}
                          className="group relative aspect-[3/4] rounded-xl overflow-hidden border border-stone-200 bg-stone-100"
                        >
                          <img src={url} alt="" className="h-full w-full object-cover" />
                          <div className="absolute inset-x-0 bottom-0 bg-black/60 p-1.5 flex items-center justify-between opacity-0 group-hover:opacity-100 transition">
                            <div className="flex gap-1">
                              <button
                                type="button"
                                onClick={() => moveGalleryItem(idx, -1)}
                                className="rounded p-1 text-white hover:bg-white/20"
                                title="Lên trước"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveGalleryItem(idx, 1)}
                                className="rounded p-1 text-white hover:bg-white/20"
                                title="Ra sau"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setDraft({
                                  ...draft,
                                  gallery: draft.gallery.filter((_, i) => i !== idx),
                                })
                              }
                              className="rounded p-1 text-red-300 hover:bg-white/20"
                              title="Xóa ảnh"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* TAB 3: MAP & EVENTS */}
                {activeTab === 'map' && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-stone-800">Địa điểm & Bản đồ</h3>
                        <p className="text-xs text-stone-500">
                          Nhập địa chỉ hoặc tọa độ (Lat, Lng) rồi bấm "Tạo bản đồ" hoặc dán link
                          nhúng Google Maps.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const newEvt: EventLocation = {
                            id: `evt-${Date.now()}`,
                            title: 'Tiệc Cưới',
                            dateTime: draft.weddingDate.slice(0, 16),
                            lunarDate: '',
                            venueName: '',
                            address: '',
                            mapShareUrl: '',
                            mapEmbedUrl: '',
                            lat: '',
                            lng: '',
                          };
                          setDraft({ ...draft, events: [...draft.events, newEvt] });
                        }}
                        className="inline-flex items-center gap-1 rounded-xl bg-stone-900 px-3 py-2 text-sm font-medium text-white hover:bg-stone-700"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Thêm địa điểm</span>
                      </button>
                    </div>

                    {draft.events.map((evt, idx) => {
                      const updateEvt = (patch: Partial<EventLocation>) => {
                        const next = [...draft.events];
                        next[idx] = { ...evt, ...patch };
                        setDraft({ ...draft, events: next });
                      };

                      return (
                        <div
                          key={evt.id}
                          className="rounded-2xl border border-stone-200 p-4 space-y-4 bg-stone-50/40"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-stone-800">
                              Địa điểm #{idx + 1}: {evt.title || 'Chưa đặt tên'}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setDraft({
                                  ...draft,
                                  events: draft.events.filter((_, i) => i !== idx),
                                })
                              }
                              className="text-xs text-red-600 hover:underline"
                            >
                              Xóa địa điểm
                            </button>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <input
                              placeholder="Tên lễ (VD: Lễ Thành Hôn)"
                              value={evt.title}
                              onChange={(e) => updateEvt({ title: e.target.value })}
                              className="rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white"
                            />
                            <input
                              type="datetime-local"
                              value={evt.dateTime.slice(0, 16)}
                              onChange={(e) => updateEvt({ dateTime: e.target.value })}
                              className="rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white"
                            />
                            <input
                              placeholder="Ngày âm lịch"
                              value={evt.lunarDate}
                              onChange={(e) => updateEvt({ lunarDate: e.target.value })}
                              className="rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white"
                            />
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <input
                              placeholder="Tên nhà hàng / Tư gia"
                              value={evt.venueName}
                              onChange={(e) => updateEvt({ venueName: e.target.value })}
                              className="rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white"
                            />
                            <input
                              placeholder="Địa chỉ đầy đủ"
                              value={evt.address}
                              onChange={(e) => updateEvt({ address: e.target.value })}
                              className="rounded-lg border border-stone-300 px-3 py-2 text-sm bg-white"
                            />
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                            <div>
                              <label className="block text-xs text-stone-500 mb-1">
                                Vĩ độ (Latitude)
                              </label>
                              <input
                                placeholder="10.7769"
                                value={evt.lat || ''}
                                onChange={(e) => updateEvt({ lat: e.target.value })}
                                className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm bg-white"
                              />
                            </div>
                            <div>
                              <label className="block text-xs text-stone-500 mb-1">
                                Kinh độ (Longitude)
                              </label>
                              <input
                                placeholder="106.6951"
                                value={evt.lng || ''}
                                onChange={(e) => updateEvt({ lng: e.target.value })}
                                className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm bg-white"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                updateEvt({
                                  mapEmbedUrl: buildMapEmbedUrl(evt.lat, evt.lng, evt.address),
                                  mapShareUrl: buildMapShareUrl(evt.lat, evt.lng, evt.address),
                                })
                              }
                              className="md:col-span-2 rounded-lg bg-stone-800 px-3 py-2 text-sm font-medium text-white hover:bg-stone-700"
                            >
                              Tự động tạo bản đồ từ Tọa độ / Địa chỉ
                            </button>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs text-stone-500 mb-1">
                                Link nút "Chỉ đường" (Google Maps)
                              </label>
                              <input
                                placeholder="https://maps.google.com/?q=..."
                                value={evt.mapShareUrl}
                                onChange={(e) => updateEvt({ mapShareUrl: e.target.value })}
                                className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm bg-white"
                              />
                            </div>
                            <div>
                              <label className="block text-xs text-stone-500 mb-1">
                                Link nhúng bản đồ (hoặc dán nguyên thẻ &lt;iframe&gt;)
                              </label>
                              <input
                                placeholder="https://maps.google.com/maps?..."
                                value={evt.mapEmbedUrl}
                                onChange={(e) =>
                                  updateEvt({ mapEmbedUrl: extractIframeSrc(e.target.value) })
                                }
                                className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm bg-white"
                              />
                            </div>
                          </div>

                          {evt.mapEmbedUrl && (
                            <div className="rounded-xl overflow-hidden border border-stone-200 h-52 bg-stone-100">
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
                )}

                {/* TAB 4: MUSIC */}
                {activeTab === 'music' && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={draft.music.enabled}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              music: { ...draft.music, enabled: e.target.checked },
                            })
                          }
                          className="h-4 w-4 rounded text-rose-600"
                        />
                        <span className="font-medium text-stone-800">Bật nhạc nền trên thiệp</span>
                      </label>

                      <div>
                        <input
                          ref={musicInputRef}
                          type="file"
                          accept="audio/*"
                          onChange={handleMusicUpload}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={uploadingMusic}
                          onClick={() => musicInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-50"
                        >
                          {uploadingMusic ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Upload className="h-4 w-4" />
                          )}
                          <span>Tải file MP3 riêng</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {MUSIC_PRESETS.map((m) => {
                        const selected = draft.music.url === m.url;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                music: { ...draft.music, enabled: true, title: m.title, url: m.url },
                              })
                            }
                            className={`text-left rounded-xl border p-3.5 transition flex items-center justify-between ${
                              selected
                                ? 'border-rose-600 bg-rose-50/60'
                                : 'border-stone-200 hover:bg-stone-50'
                            }`}
                          >
                            <div>
                              <p className="font-medium text-sm text-stone-900">{m.title}</p>
                              <p className="text-xs text-stone-500">{m.artist}</p>
                            </div>
                            {selected && <Check className="h-4 w-4 text-rose-600" />}
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-stone-200">
                      <div>
                        <label className="block text-sm font-medium text-stone-700 mb-1">
                          Tên bài hát hiển thị
                        </label>
                        <input
                          value={draft.music.title}
                          onChange={(e) =>
                            setDraft({ ...draft, music: { ...draft.music, title: e.target.value } })
                          }
                          className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-stone-700 mb-1">
                          Link file MP3
                        </label>
                        <input
                          value={draft.music.url}
                          onChange={(e) =>
                            setDraft({ ...draft, music: { ...draft.music, url: e.target.value } })
                          }
                          className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                        />
                      </div>
                    </div>

                    {draft.music.url && (
                      <div className="rounded-xl bg-stone-100 p-4">
                        <p className="text-xs font-medium text-stone-600 mb-2">
                          Nghe thử: {draft.music.title}
                        </p>
                        <audio controls src={draft.music.url} className="w-full" />
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 5: STORY & QR */}
                {activeTab === 'story' && (
                  <div className="space-y-8">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-stone-800">Câu chuyện tình yêu</h3>
                        <button
                          type="button"
                          onClick={() => {
                            const item: LoveStoryItem = {
                              id: `st-${Date.now()}`,
                              date: 'Tháng .../2026',
                              title: 'Kỷ niệm mới',
                              description: '',
                            };
                            setDraft({ ...draft, story: [...draft.story, item] });
                          }}
                          className="inline-flex items-center gap-1 rounded-xl bg-stone-900 px-3 py-1.5 text-sm font-medium text-white"
                        >
                          <Plus className="h-4 w-4" />
                          <span>Thêm mốc</span>
                        </button>
                      </div>

                      {draft.story.map((st, idx) => {
                        const updateSt = (patch: Partial<LoveStoryItem>) => {
                          const next = [...draft.story];
                          next[idx] = { ...st, ...patch };
                          setDraft({ ...draft, story: next });
                        };
                        return (
                          <div
                            key={st.id}
                            className="rounded-xl border border-stone-200 p-3.5 space-y-2 bg-stone-50/40"
                          >
                            <div className="flex gap-2">
                              <input
                                placeholder="Thời gian (VD: 05/2023)"
                                value={st.date}
                                onChange={(e) => updateSt({ date: e.target.value })}
                                className="w-40 rounded-lg border border-stone-300 px-3 py-1.5 text-sm bg-white"
                              />
                              <input
                                placeholder="Tiêu đề kỷ niệm"
                                value={st.title}
                                onChange={(e) => updateSt({ title: e.target.value })}
                                className="flex-1 rounded-lg border border-stone-300 px-3 py-1.5 text-sm bg-white"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setDraft({
                                    ...draft,
                                    story: draft.story.filter((_, i) => i !== idx),
                                  })
                                }
                                className="rounded-lg p-1.5 text-stone-400 hover:text-red-600"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                            <textarea
                              rows={2}
                              placeholder="Mô tả kỷ niệm..."
                              value={st.description}
                              onChange={(e) => updateSt({ description: e.target.value })}
                              className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm bg-white"
                            />
                          </div>
                        );
                      })}
                    </div>

                    {/* Bank & QR */}
                    <div className="pt-6 border-t border-stone-200 grid grid-cols-1 md:grid-cols-2 gap-6">
                      {(['groom', 'bride'] as const).map((role) => {
                        const person = draft[role];
                        const updatePerson = (patch: Partial<typeof person>) =>
                          setDraft({ ...draft, [role]: { ...person, ...patch } });
                        return (
                          <div
                            key={role}
                            className="rounded-2xl border border-stone-200 p-4 space-y-3"
                          >
                            <h4 className="font-semibold text-stone-800">
                              Mừng cưới {role === 'groom' ? 'Chú Rể' : 'Cô Dâu'}
                            </h4>
                            <ImageUploader
                              label="Ảnh mã QR ngân hàng"
                              value={person.qrUrl}
                              onChange={(url) => updatePerson({ qrUrl: url })}
                              folder={`qr/${draft.slug}`}
                              aspectClass="aspect-square max-w-[180px]"
                            />
                            <input
                              placeholder="Tên ngân hàng (VD: Vietcombank)"
                              value={person.bankName}
                              onChange={(e) => updatePerson({ bankName: e.target.value })}
                              className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            />
                            <input
                              placeholder="Số tài khoản"
                              value={person.bankAccount}
                              onChange={(e) => updatePerson({ bankAccount: e.target.value })}
                              className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            />
                            <input
                              placeholder="Tên chủ tài khoản"
                              value={person.bankOwner}
                              onChange={(e) => updatePerson({ bankOwner: e.target.value })}
                              className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* TAB 6: RSVP */}
                {activeTab === 'rsvp' && (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex gap-3">
                        <div className="rounded-xl bg-stone-100 px-4 py-2">
                          <p className="text-xs text-stone-500">Tổng phản hồi</p>
                          <p className="text-lg font-bold">{rsvpStats.totalReplies}</p>
                        </div>
                        <div className="rounded-xl bg-emerald-50 px-4 py-2">
                          <p className="text-xs text-emerald-700">Sẽ tham dự</p>
                          <p className="text-lg font-bold text-emerald-800">
                            {rsvpStats.yesCount} nhóm ({rsvpStats.totalGuests} khách)
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={exportRsvpCsv}
                        disabled={rsvps.length === 0}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 px-3 py-2 text-sm font-medium hover:bg-stone-50 disabled:opacity-50"
                      >
                        <Download className="h-4 w-4" />
                        <span>Xuất Excel (CSV)</span>
                      </button>
                    </div>

                    {rsvps.length === 0 ? (
                      <p className="text-sm text-stone-500 py-8 text-center">
                        Chưa có khách mời nào xác nhận hoặc gửi lời chúc cho thiệp này.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {rsvps.map((r) => (
                          <div
                            key={r.id}
                            className="rounded-xl border border-stone-200 p-4 flex items-start justify-between gap-4"
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-stone-900">{r.guestName}</span>
                                {r.phone && (
                                  <span className="text-xs text-stone-500">({r.phone})</span>
                                )}
                                <span
                                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                                    r.attending === 'yes'
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : r.attending === 'no'
                                      ? 'bg-red-100 text-red-700'
                                      : 'bg-amber-100 text-amber-700'
                                  }`}
                                >
                                  {r.attending === 'yes'
                                    ? `Tham dự (${r.guestCount} người)`
                                    : r.attending === 'no'
                                    ? 'Bận không đến'
                                    : 'Chưa chắc chắn'}
                                </span>
                                {r.eventChoice && (
                                  <span className="text-xs text-stone-500">• {r.eventChoice}</span>
                                )}
                              </div>
                              {r.wish && <p className="text-sm text-stone-700">{r.wish}</p>}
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
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
