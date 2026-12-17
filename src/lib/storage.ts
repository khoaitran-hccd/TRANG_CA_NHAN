import { WEDDINGS } from '../data/presets';
import { GuestInvite, GuestVisit, RsvpEntry, WeddingData } from '../types/wedding';
import { isSupabaseConfigured, supabase } from './supabase';

const LOCAL_RSVPS_KEY = 'wedding_app_rsvps_v1';
const LOCAL_GUESTS_KEY = 'wedding_app_guests_v1';
const LOCAL_VISITS_KEY = 'wedding_app_visits_v1';
const VISITOR_ID_KEY = 'wedding_app_visitor_id_v1';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

export function getOrCreateVisitorId(): string {
  let id = localStorage.getItem(VISITOR_ID_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(VISITOR_ID_KEY, id);
  }
  return id;
}

export async function getWeddingBySlug(slug: string): Promise<WeddingData | null> {
  return WEDDINGS.find((w) => w.slug === slug && w.isPublished) || null;
}

export async function getFirstPublishedWedding(): Promise<WeddingData | null> {
  return WEDDINGS.find((w) => w.isPublished) || WEDDINGS[0] || null;
}

// ==================== GUESTS (CÁ NHÂN HÓA LỜI MỜI) ====================

export async function listGuests(): Promise<GuestInvite[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('guests')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []).map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      relationship: row.relationship,
      customMessage: row.custom_message || '',
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  return readJson<GuestInvite[]>(LOCAL_GUESTS_KEY, []);
}

export async function getGuestBySlug(slug: string): Promise<GuestInvite | null> {
  if (!slug) return null;
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('guests')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return {
      id: data.id,
      slug: data.slug,
      name: data.name,
      relationship: data.relationship,
      customMessage: data.custom_message || '',
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  return readJson<GuestInvite[]>(LOCAL_GUESTS_KEY, []).find((g) => g.slug === slug) || null;
}

export async function saveGuest(
  guest: Omit<GuestInvite, 'createdAt' | 'updatedAt'>
): Promise<GuestInvite> {
  const now = new Date().toISOString();
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('guests')
      .upsert(
        {
          id: guest.id,
          slug: guest.slug,
          name: guest.name,
          relationship: guest.relationship,
          custom_message: guest.customMessage || '',
          updated_at: now,
        },
        { onConflict: 'id' }
      )
      .select('*')
      .single();

    if (error) throw error;
    return {
      id: data.id,
      slug: data.slug,
      name: data.name,
      relationship: data.relationship,
      customMessage: data.custom_message || '',
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  const all = readJson<GuestInvite[]>(LOCAL_GUESTS_KEY, []);
  const existingIdx = all.findIndex((g) => g.id === guest.id);
  const saved: GuestInvite = {
    ...guest,
    createdAt: existingIdx >= 0 ? all[existingIdx].createdAt : now,
    updatedAt: now,
  };
  if (existingIdx >= 0) {
    all[existingIdx] = saved;
  } else {
    all.unshift(saved);
  }
  writeJson(LOCAL_GUESTS_KEY, all);
  return saved;
}

export async function deleteGuest(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('guests').delete().eq('id', id);
    if (error) throw error;
    return;
  }
  writeJson(
    LOCAL_GUESTS_KEY,
    readJson<GuestInvite[]>(LOCAL_GUESTS_KEY, []).filter((g) => g.id !== id)
  );
}

// ==================== VISITS (THỐNG KÊ TRUY CẬP) ====================

export async function logVisit(guestSlug: string, guestName: string): Promise<void> {
  const visitorId = getOrCreateVisitorId();
  const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
  const deviceInfo = isMobile ? 'Điện thoại' : 'Máy tính';

  if (isSupabaseConfigured && supabase) {
    await supabase.from('guest_visits').insert({
      guest_slug: guestSlug || 'chung',
      guest_name: guestName || 'Khách chung',
      visitor_id: visitorId,
      device_info: deviceInfo,
    });
    return;
  }

  const all = readJson<GuestVisit[]>(LOCAL_VISITS_KEY, []);
  all.unshift({
    id: crypto.randomUUID(),
    guestSlug: guestSlug || 'chung',
    guestName: guestName || 'Khách chung',
    visitorId,
    deviceInfo,
    visitedAt: new Date().toISOString(),
  });
  writeJson(LOCAL_VISITS_KEY, all.slice(0, 500));
}

export async function listVisits(): Promise<GuestVisit[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('guest_visits')
      .select('*')
      .order('visited_at', { ascending: false })
      .limit(500);
    if (error) throw error;
    return (data || []).map((row) => ({
      id: row.id,
      guestSlug: row.guest_slug,
      guestName: row.guest_name,
      visitorId: row.visitor_id,
      deviceInfo: row.device_info || '',
      visitedAt: row.visited_at,
    }));
  }

  return readJson<GuestVisit[]>(LOCAL_VISITS_KEY, []);
}

// ==================== RSVPS & LỜI CHÚC ====================

export async function listAllRsvps(): Promise<RsvpEntry[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('rsvps')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data || []).map((row) => ({
      id: row.id,
      weddingId: row.wedding_id,
      guestSlug: row.guest_slug || '',
      guestName: row.guest_name,
      phone: row.phone || '',
      attending: row.attending,
      guestCount: row.guest_count,
      eventChoice: row.event_choice || '',
      wish: row.wish || '',
      createdAt: row.created_at,
    }));
  }

  return readJson<RsvpEntry[]>(LOCAL_RSVPS_KEY, []);
}

export async function submitRsvp(
  entry: Omit<RsvpEntry, 'id' | 'createdAt'>
): Promise<RsvpEntry> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('rsvps')
      .insert({
        wedding_id: entry.weddingId,
        guest_slug: entry.guestSlug || '',
        guest_name: entry.guestName,
        phone: entry.phone || '',
        attending: entry.attending,
        guest_count: entry.guestCount,
        event_choice: entry.eventChoice,
        wish: entry.wish,
      })
      .select('*')
      .single();

    if (error) throw error;
    return {
      id: data.id,
      weddingId: data.wedding_id,
      guestSlug: data.guest_slug || '',
      guestName: data.guest_name,
      phone: data.phone || '',
      attending: data.attending,
      guestCount: data.guest_count,
      eventChoice: data.event_choice || '',
      wish: data.wish || '',
      createdAt: data.created_at,
    };
  }

  const newEntry: RsvpEntry = {
    ...entry,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  const all = readJson<RsvpEntry[]>(LOCAL_RSVPS_KEY, []);
  all.unshift(newEntry);
  writeJson(LOCAL_RSVPS_KEY, all);
  return newEntry;
}

export async function deleteRsvp(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('rsvps').delete().eq('id', id);
    if (error) throw error;
    return;
  }

  writeJson(
    LOCAL_RSVPS_KEY,
    readJson<RsvpEntry[]>(LOCAL_RSVPS_KEY, []).filter((r) => r.id !== id)
  );
}
