import { createDefaultWedding } from '../data/presets';
import { RsvpEntry, WeddingData } from '../types/wedding';
import { blobToDataUrl, compressImage } from './imageUtils';
import { isSupabaseConfigured, supabase } from './supabase';

const LOCAL_WEDDINGS_KEY = 'wedding_app_weddings_v1';
const LOCAL_RSVPS_KEY = 'wedding_app_rsvps_v1';

function readLocalWeddings(): WeddingData[] {
  try {
    const raw = localStorage.getItem(LOCAL_WEDDINGS_KEY);
    if (!raw) {
      const demo = [createDefaultWedding()];
      localStorage.setItem(LOCAL_WEDDINGS_KEY, JSON.stringify(demo));
      return demo;
    }
    const parsed = JSON.parse(raw) as WeddingData[];
    return parsed.length > 0 ? parsed : [createDefaultWedding()];
  } catch {
    return [createDefaultWedding()];
  }
}

function writeLocalWeddings(items: WeddingData[]): void {
  localStorage.setItem(LOCAL_WEDDINGS_KEY, JSON.stringify(items));
}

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

export async function listWeddings(): Promise<WeddingData[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('weddings')
      .select('id, slug, is_published, data, updated_at')
      .order('updated_at', { ascending: false });

    if (error) throw error;
    return (data || []).map((row) => ({
      ...(row.data as WeddingData),
      id: row.id,
      slug: row.slug,
      isPublished: row.is_published,
      updatedAt: row.updated_at,
    }));
  }

  return readLocalWeddings();
}

export async function getWeddingBySlug(slug: string): Promise<WeddingData | null> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('weddings')
      .select('id, slug, is_published, data, updated_at')
      .eq('slug', slug)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;
    return {
      ...(data.data as WeddingData),
      id: data.id,
      slug: data.slug,
      isPublished: data.is_published,
      updatedAt: data.updated_at,
    };
  }

  const all = readLocalWeddings();
  return all.find((w) => w.slug === slug) || null;
}

export async function getFirstPublishedWedding(): Promise<WeddingData | null> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('weddings')
      .select('id, slug, is_published, data, updated_at')
      .eq('is_published', true)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;
    return {
      ...(data.data as WeddingData),
      id: data.id,
      slug: data.slug,
      isPublished: data.is_published,
      updatedAt: data.updated_at,
    };
  }

  const all = readLocalWeddings();
  return all.find((w) => w.isPublished) || all[0] || null;
}

export async function saveWedding(wedding: WeddingData): Promise<WeddingData> {
  const updated: WeddingData = {
    ...wedding,
    updatedAt: new Date().toISOString(),
  };

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('weddings')
      .upsert(
        {
          id: updated.id,
          slug: updated.slug,
          is_published: updated.isPublished,
          data: updated,
          updated_at: updated.updatedAt,
        },
        { onConflict: 'id' }
      )
      .select('id, slug, is_published, data, updated_at')
      .single();

    if (error) throw error;
    return {
      ...(data.data as WeddingData),
      id: data.id,
      slug: data.slug,
      isPublished: data.is_published,
      updatedAt: data.updated_at,
    };
  }

  const all = readLocalWeddings();
  const idx = all.findIndex((w) => w.id === updated.id);
  if (idx >= 0) {
    all[idx] = updated;
  } else {
    all.unshift(updated);
  }
  writeLocalWeddings(all);
  return updated;
}

export async function deleteWedding(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('weddings').delete().eq('id', id);
    if (error) throw error;
    return;
  }

  const all = readLocalWeddings().filter((w) => w.id !== id);
  writeLocalWeddings(all);
}

/**
 * Upload ảnh hoặc file nhạc MP3 lên Supabase Storage (hoặc DataURL nếu chạy Local Demo)
 */
export async function uploadAsset(file: File, folder = 'images'): Promise<string> {
  const isImage = file.type.startsWith('image/');
  const processedBlob = isImage ? await compressImage(file) : file;

  if (isSupabaseConfigured && supabase) {
    const ext = isImage ? 'jpg' : file.name.split('.').pop() || 'bin';
    const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage
      .from('wedding-assets')
      .upload(fileName, processedBlob, {
        contentType: isImage ? 'image/jpeg' : file.type,
        upsert: false,
      });

    if (error) throw error;
    const { data } = supabase.storage.from('wedding-assets').getPublicUrl(fileName);
    return data.publicUrl;
  }

  return blobToDataUrl(processedBlob);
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

export async function deleteRsvp(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('rsvps').delete().eq('id', id);
    if (error) throw error;
    return;
  }

  const all = readLocalRsvps().filter((r) => r.id !== id);
  writeLocalRsvps(all);
}
