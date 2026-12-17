import { RelationshipType, ThemeId, WeddingData } from '../types/wedding';

export const RELATIONSHIP_LABELS: Record<RelationshipType, string> = {
  ban_be: 'Bạn bè',
  anh_chi: 'Anh / Chị / Đồng nghiệp',
  nguoi_than: 'Người thân / Ông bà / Cô bác',
  em: 'Em',
};

export function getInvitationMessageByRelationship(
  rel: RelationshipType,
  guestName?: string
): string {
  const who = guestName?.trim() || '';
  switch (rel) {
    case 'anh_chi':
      return `Vợ chồng em sắp chính thức về chung một nhà. Kính mời ${
        who || 'anh/chị'
      } bớt chút thời gian quý báu đến chung vui, nâng ly chúc phúc và sẻ chia niềm vui trọn vẹn cùng gia đình chúng em ạ!`;
    case 'nguoi_than':
      return `Sau thời gian gắn bó yêu thương, hai cháu chính thức nên duyên vợ chồng. Kính mời ${
        who || 'ông bà, cô bác'
      } cùng gia đình đến tham dự lễ cưới, chứng kiến và ban lời chúc phúc cho ngày trọng đại của hai cháu!`;
    case 'em':
      return `Anh chị sắp chính thức về chung một nhà rồi đây. Mong ${
        who || 'em'
      } sắp xếp thời gian đến chung vui, lưu lại những khoảnh khắc đẹp và chúc phúc cho anh chị trong ngày đặc biệt này nhé!`;
    case 'ban_be':
    default:
      return `Đức Hùng và Cô Dâu sắp bước sang một chương mới thật đặc biệt. Thật vui nếu có ${
        who || 'bạn'
      } đến chung vui, nâng ly chúc mừng và lưu lại những kỷ niệm đẹp cùng tụi mình trong ngày hạnh phúc này!`;
  }
}

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  description: string;
  bgPage: string;
  bgCard: string;
  bgAccentSoft: string;
  textPrimary: string;
  textMuted: string;
  accent: string;
  accentBg: string;
  accentHover: string;
  border: string;
}

export const THEMES: Record<ThemeId, ThemeConfig> = {
  'luxury-burgundy': {
    id: 'luxury-burgundy',
    name: 'Đỏ Son Hoàng Gia & Vàng Gold',
    description: 'Sang trọng, nổi bật, quyền quý',
    bgPage: 'bg-[#faf6f0]',
    bgCard: 'bg-white',
    bgAccentSoft: 'bg-[#f4ece2]',
    textPrimary: 'text-stone-800',
    textMuted: 'text-stone-600',
    accent: 'text-[#991b1b]',
    accentBg: 'bg-gradient-to-r from-[#991b1b] via-[#b91c1c] to-[#991b1b]',
    accentHover: 'hover:from-[#7f1d1d] hover:via-[#991b1b] hover:to-[#7f1d1d]',
    border: 'border-[#d4af37]/50',
  },
  'emerald-gold': {
    id: 'emerald-gold',
    name: 'Xanh Lục Bảo & Vàng Champagne',
    description: 'Quý phái, hiện đại, nổi bật',
    bgPage: 'bg-[#f5f8f6]',
    bgCard: 'bg-white',
    bgAccentSoft: 'bg-[#eaf1ed]',
    textPrimary: 'text-stone-800',
    textMuted: 'text-stone-600',
    accent: 'text-[#14533c]',
    accentBg: 'bg-gradient-to-r from-[#14533c] to-[#1e6b4f]',
    accentHover: 'hover:from-[#0e3f2d] hover:to-[#16543d]',
    border: 'border-[#c8dcd2]',
  },
  'royal-navy': {
    id: 'royal-navy',
    name: 'Xanh Navy Hoàng Gia & Vàng Đồng',
    description: 'Lịch lãm, sâu lắng, đẳng cấp',
    bgPage: 'bg-[#f5f7fa]',
    bgCard: 'bg-white',
    bgAccentSoft: 'bg-[#eaeff5]',
    textPrimary: 'text-slate-800',
    textMuted: 'text-slate-600',
    accent: 'text-[#1e3a5f]',
    accentBg: 'bg-gradient-to-r from-[#1e3a5f] to-[#2b4f7e]',
    accentHover: 'hover:from-[#162c49] hover:to-[#213e65]',
    border: 'border-[#cbd6e4]',
  },
  'rose-gold': {
    id: 'rose-gold',
    name: 'Hồng Đào & Vàng Champage',
    description: 'Trẻ trung, tươi sáng, lãng mạn',
    bgPage: 'bg-[#fff9f7]',
    bgCard: 'bg-white',
    bgAccentSoft: 'bg-gradient-to-b from-rose-50/80 via-pink-50/40 to-amber-50/30',
    textPrimary: 'text-stone-700',
    textMuted: 'text-stone-500',
    accent: 'text-rose-600',
    accentBg: 'bg-gradient-to-r from-rose-500 to-pink-500',
    accentHover: 'hover:from-rose-600 hover:to-pink-600',
    border: 'border-rose-100',
  },
  'sage-botanical': {
    id: 'sage-botanical',
    name: 'Xanh Olive & Lá Mộc',
    description: 'Tự nhiên, thanh lịch, sân vườn',
    bgPage: 'bg-[#f6f8f5]',
    bgCard: 'bg-white',
    bgAccentSoft: 'bg-emerald-50/60',
    textPrimary: 'text-stone-800',
    textMuted: 'text-stone-500',
    accent: 'text-emerald-800',
    accentBg: 'bg-emerald-800',
    accentHover: 'hover:bg-emerald-900',
    border: 'border-emerald-200',
  },
  'minimalist-ivory': {
    id: 'minimalist-ivory',
    name: 'Trắng Ngà Tối Giản',
    description: 'Hiện đại, tinh tế, sang trọng',
    bgPage: 'bg-stone-50',
    bgCard: 'bg-white',
    bgAccentSoft: 'bg-stone-100',
    textPrimary: 'text-stone-900',
    textMuted: 'text-stone-500',
    accent: 'text-amber-700',
    accentBg: 'bg-stone-900',
    accentHover: 'hover:bg-stone-800',
    border: 'border-stone-200',
  },
  'traditional-ruby': {
    id: 'traditional-ruby',
    name: 'Đỏ Son Truyền Thống',
    description: 'Ấm áp, trang trọng, hỷ sự Á Đông',
    bgPage: 'bg-[#fcf6f5]',
    bgCard: 'bg-white',
    bgAccentSoft: 'bg-red-50/70',
    textPrimary: 'text-stone-900',
    textMuted: 'text-stone-600',
    accent: 'text-red-800',
    accentBg: 'bg-red-800',
    accentHover: 'hover:bg-red-900',
    border: 'border-red-200',
  },
};

export interface MusicPreset {
  id: string;
  title: string;
  artist: string;
  url: string;
}

export const MUSIC_PRESETS: MusicPreset[] = [
  {
    id: 'piano-romance',
    title: 'Beautiful In White (Piano Instrumental)',
    artist: 'Nhạc Không Lời',
    url: 'https://cdn.pixabay.com/audio/2022/02/22/audio_d1718ab41b.mp3',
  },
  {
    id: 'wedding-day',
    title: 'Wedding Day Acoustic',
    artist: 'Guitar & Piano',
    url: 'https://cdn.pixabay.com/audio/2023/05/16/audio_166b9c7242.mp3',
  },
  {
    id: 'romantic-strings',
    title: 'Endless Love Strings',
    artist: 'Hòa Tấu Dây',
    url: 'https://cdn.pixabay.com/audio/2022/05/27/audio_1808fbf07a.mp3',
  },
  {
    id: 'gentle-morning',
    title: 'A Thousand Years (Soft)',
    artist: 'Piano Nhẹ Nhàng',
    url: 'https://cdn.pixabay.com/audio/2021/11/25/audio_91b32e02f9.mp3',
  },
];

export const createDefaultWedding = (overrides?: Partial<WeddingData>): WeddingData => {
  const id = overrides?.id || crypto.randomUUID();
  const now = new Date().toISOString();
  return {
    id,
    slug: 'hung-lan',
    isPublished: true,
    theme: 'luxury-burgundy',
    effect: 'petals',
    heroImageUrl:
      'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1600&q=80',
    weddingDate: '2027-02-14T11:00:00',
    invitationGreeting: 'Chung Vui Ngày Hạnh Phúc',
    invitationMessage:
      'Sau hành trình yêu thương và gắn bó, chúng mình chính thức về chung một nhà. Rất mong có sự hiện diện của ông bà, cô bác, anh chị và những người bạn thân thiết để cùng nâng ly chúc mừng và sẻ chia khoảnh khắc ý nghĩa này!',
    thankYouMessage:
      'Cảm ơn ông bà, cô bác, anh chị và bạn bè đã dành thời gian quý báu đến chung vui, gửi lời chúc phúc và đồng hành cùng chúng mình trong chặng đường mới.',
    groom: {
      fullName: 'Trần Đức Hùng',
      shortName: 'Đức Hùng',
      fatherName: 'Ông Trần Văn Minh',
      motherName: 'Bà Trịnh Thị Hương',
      familyAddress: 'Phủ Lý, Ninh Bình',
      photoUrl:
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80',
      bio: 'Chàng kỹ sư thích cà phê sáng và những chuyến đi xa cùng người thương.',
      bankName: 'Vietcombank',
      bankAccount: '0071001234567',
      bankOwner: 'TRAN DUC HUNG',
      qrUrl: '',
    },
    bride: {
      fullName: 'Cô Dâu',
      shortName: 'Cô Dâu',
      fatherName: 'Bố Cô Dâu',
      motherName: 'Mẹ Cô Dâu',
      familyAddress: 'Nhà Cô Dâu',
      photoUrl:
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80',
      bio: 'Cô gái yêu hoa, thích nấu ăn và tin vào những điều dịu dàng.',
      bankName: 'Techcombank',
      bankAccount: '19031234567890',
      bankOwner: 'CO DAU',
      qrUrl: '',
    },
    events: [
      {
        id: 'evt-1',
        title: 'Lễ Nạp Tài',
        dateTime: '2027-02-13T09:00',
        lunarDate: 'Nhằm ngày 08 tháng Giêng năm Đinh Mùi',
        venueName: 'Tư Gia Nhà Gái',
        address: '123 Nguyễn Đình Chiểu, Phường 6, Quận 3, TP. HCM',
        mapShareUrl: 'https://maps.google.com/?q=10.7769,106.6951',
        mapEmbedUrl: 'https://maps.google.com/maps?q=10.7769,106.6951&z=15&output=embed',
        directionLabel: 'Nhà Cô Dâu',
        note: '17h cùng ngày dùng bữa thân mật',
        lat: '10.7769',
        lng: '106.6951',
      },
      {
        id: 'evt-2',
        title: 'Lễ Thành Hôn',
        dateTime: '2027-02-14T11:30',
        lunarDate: 'Nhằm ngày 09 tháng Giêng năm Đinh Mùi',
        venueName: 'Trung tâm Tiệc cưới White Palace',
        address: '194 Hoàng Văn Thụ, Phường 9, Phú Nhuận, TP. HCM',
        mapShareUrl: 'https://maps.google.com/?q=10.7995,106.6746',
        mapEmbedUrl: 'https://maps.google.com/maps?q=10.7995,106.6746&z=15&output=embed',
        directionLabel: 'Nhà Chú Rể',
        lat: '10.7995',
        lng: '106.6746',
      },
    ],
    story: [
      {
        id: 'st-1',
        date: 'Tháng 05/2023',
        title: 'Lần đầu gặp gỡ',
        description: 'Một buổi chiều mưa nhẹ ở quán cà phê quen, ánh mắt chạm nhau và câu chuyện bắt đầu.',
        imageUrl:
          'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1000&q=80',
      },
      {
        id: 'st-2',
        date: 'Tháng 12/2024',
        title: 'Chuyến đi Đà Lạt',
        description: 'Cùng nhau đón bình minh trên đồi thông và nhận ra đây chính là người mình muốn đi cùng suốt đời.',
        imageUrl:
          'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=1000&q=80',
      },
      {
        id: 'st-3',
        date: 'Tháng 02/2027',
        title: 'Về chung một nhà',
        description: 'Lời cầu hôn ngọt ngào dưới ánh nến, mở ra chương mới hạnh phúc của hai đứa.',
        imageUrl:
          'https://images.unsplash.com/photo-1520854221256-17451cc331bf?auto=format&fit=crop&w=1000&q=80',
      },
    ],
    gallery: [
      'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1520854221256-17451cc331bf?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1529636798458-92182e662485?auto=format&fit=crop&w=1000&q=80',
    ],
    music: {
      enabled: true,
      title: MUSIC_PRESETS[0].title,
      url: MUSIC_PRESETS[0].url,
      autoPlayOnInteract: true,
    },
    updatedAt: now,
    ...overrides,
  };
};

/**
 * DANH SÁCH THIỆP CƯỚI CÁC CẶP ĐÔI (Sửa trực tiếp tại đây rồi nhắn "up")
 * - Phần tử đầu tiên là thiệp mặc định khi vào trang chủ (/)
 * - Mỗi cặp đôi có 1 `slug` riêng để truy cập theo link: https://tenmiencuaban/<slug>
 */
export const WEDDINGS: WeddingData[] = [
  createDefaultWedding({
    id: 'hung-lan',
    slug: 'hung-lan',
  }),
];

