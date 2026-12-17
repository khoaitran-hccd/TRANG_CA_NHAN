import { WEDDINGS } from '../data/presets';
import { RsvpEntry, WeddingData } from '../types/wedding';
import { isSupabaseConfigured, supabase } from './supabase';

const LOCAL_RSVPS_KEY = 'wedding_app_rsvps_v1';

function readLocalRsvps(): RsvpEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_RSVPS_KEY);
    return raw ? (JSON.parse(raw) as RsvpEntry[]) : [];
  } catch {
    return [];
  }
}

function writeLocalRsvps(items: RsvpEntry[]): void {
  localStorage.setItem(LOCAL_RSVPS_KEY, JSON.stringify(items));
}

export async function getWeddingBySlug(slug: string): Promise<WeddingData | null> {
  return WEDDINGS.find((w) => w.slug === slug && w.isPublished) || null;
}

export async function getFirstPublishedWedding(): Promise<WeddingData | null> {
  return WEDDINGS.find((w) => w.isPublished) || WEDDINGS[0] || null;
}

export async function listRsvps(weddingId: string): Promise<RsvpEntry[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('rsvps')
      .select('*')
      .eq('wedding_id', weddingId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data || []).map((row) => ({
      id: row.id,
      weddingId: row.wedding_id,
      guestName: row.guest_name,
      phone: row.phone || '',
      attending: row.attending,
      guestCount: row.guest_count,
      eventChoice: row.event_choice || '',
      wish: row.wish || '',
      createdAt: row.created_at,
    }));
  }

  return readLocalRsvps().filter((r) => r.weddingId === weddingId);
}

export async function submitRsvp(
  entry: Omit<RsvpEntry, 'id' | 'createdAt'>
): Promise<RsvpEntry> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('rsvps')
      .insert({
        wedding_id: entry.weddingId,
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
  const all = readLocalRsvps();
  all.unshift(newEntry);
  writeLocalRsvps(all);
  return newEntry;
}
