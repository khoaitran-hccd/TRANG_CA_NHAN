export type ThemeId =
  | 'luxury-burgundy'
  | 'emerald-gold'
  | 'royal-navy'
  | 'rose-gold'
  | 'sage-botanical'
  | 'minimalist-ivory'
  | 'traditional-ruby';

export type EffectType = 'petals' | 'hearts' | 'none';

export interface PersonInfo {
  fullName: string;
  shortName: string;
  fatherName: string;
  motherName: string;
  familyAddress: string;
  photoUrl: string;
  bio: string;
  bankName: string;
  bankAccount: string;
  bankOwner: string;
  qrUrl: string;
}

export interface EventLocation {
  id: string;
  title: string; // e.g., "Lễ Vu Quy", "Lễ Thành Hôn", "Tiệc Cưới"
  dateTime: string; // ISO string or readable e.g. "2027-02-14T11:00"
  lunarDate: string; // e.g. "Nhằm ngày 09 tháng Giêng năm Đinh Mùi"
  venueName: string;
  address: string;
  mapShareUrl: string; // Google Maps link for "Chỉ đường"
  mapEmbedUrl: string; // Google Maps embed iframe src or coordinates
  directionLabel?: string; // VD: "Nhà Cô Dâu"
  note?: string; // Ghi chú nhỏ bên dưới thẻ lễ (VD: "17h cùng ngày dùng bữa thân mật")
  lat?: string;
  lng?: string;
}

export interface LoveStoryItem {
  id: string;
  date: string;
  title: string;
  description: string;
  imageUrl?: string;
}

export interface WeddingData {
  id: string;
  slug: string;
  isPublished: boolean;
  theme: ThemeId;
  effect: EffectType;
  heroImageUrl: string;
  weddingDate: string; // ISO date string for countdown e.g. "2027-02-14T11:00:00"
  invitationGreeting: string;
  invitationMessage: string;
  thankYouMessage?: string;
  groom: PersonInfo;
  bride: PersonInfo;
  events: EventLocation[];
  story: LoveStoryItem[];
  gallery: string[];
  music: {
    enabled: boolean;
    title: string;
    url: string;
    autoPlayOnInteract: boolean;
  };
  updatedAt: string;
}

export interface RsvpEntry {
  id: string;
  weddingId: string;
  guestSlug?: string;
  guestName: string;
  phone?: string;
  attending: 'yes' | 'no' | 'maybe';
  guestCount: number;
  eventChoice: string;
  wish: string;
  createdAt: string;
}

export type RelationshipType = 'ban_be' | 'anh_chi' | 'nguoi_than' | 'em';

export interface GuestInvite {
  id: string;
  slug: string;
  name: string;
  relationship: RelationshipType;
  customMessage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GuestVisit {
  id: string;
  guestSlug: string;
  guestName: string;
  visitorId: string;
  deviceInfo: string;
  visitedAt: string;
}
