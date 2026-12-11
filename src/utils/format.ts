import type { LanguageCode } from '../types';

export const JUTE_DISTRICTS = [
  'Faridpur',
  'Jamalpur',
  'Tangail',
  'Kushtia',
  'Sirajganj',
  'Kishoreganj',
  'Jashore',
  'Madaripur',
  'Rajbari',
  'Pabna',
  'Bogura',
  'Rangpur',
  'Dhaka',
  'Narayanganj',
] as const;

export const JUTE_GRADES = [
  'Bangla Tossa Special (BTS)',
  'Bangla Tossa A (BTA)',
  'Bangla Tossa B (BTB)',
  'Bangla Tossa C (BTC)',
  'Bangla White A (BWA)',
  'Bangla White B (BWB)',
  'Bangla White C (BWC)',
] as const;

const DISTRICT_LABELS_BN: Record<string, string> = {
  Faridpur: 'ফরিদপুর',
  Jamalpur: 'জামালপুর',
  Tangail: 'টাঙ্গাইল',
  Kushtia: 'কুষ্টিয়া',
  Sirajganj: 'সিরাজগঞ্জ',
  Kishoreganj: 'কিশোরগঞ্জ',
  Jashore: 'যশোর',
  Madaripur: 'মাদারীপুর',
  Rajbari: 'রাজবাড়ী',
  Pabna: 'পাবনা',
  Bogura: 'বগুড়া',
  Rangpur: 'রংপুর',
  Dhaka: 'ঢাকা',
  Narayanganj: 'নারায়ণগঞ্জ',
};

const SYSTEM_IDENTITY_LABELS_BN: Record<string, string> = {
  'patsathi farmer': 'পাটসাথী কৃষক',
  'patshathi farmer': 'পাটসাথী কৃষক',
  'patsathi user': 'পাটসাথী ব্যবহারকারী',
  'patshathi user': 'পাটসাথী ব্যবহারকারী',
  'patsathi member': 'পাটসাথী সদস্য',
  'patshathi member': 'পাটসাথী সদস্য',
  'patsathi admin': 'পাটসাথী অ্যাডমিন',
  'patshathi admin': 'পাটসাথী অ্যাডমিন',
  'patsathi editorial admin': 'পাটসাথী সম্পাদকীয় অ্যাডমিন',
  'patshathi editorial admin': 'পাটসাথী সম্পাদকীয় অ্যাডমিন',
  'patsathi expert': 'পাটসাথী বিশেষজ্ঞ',
  'patshathi expert': 'পাটসাথী বিশেষজ্ঞ',
  'patsathi jute guide': 'পাটসাথী পাট নির্দেশিকা',
  'patshathi jute guide': 'পাটসাথী পাট নির্দেশিকা',
  'patsathi buyer': 'পাটসাথী ক্রেতা',
  'patshathi buyer': 'পাটসাথী ক্রেতা',
  'patsathi seller': 'পাটসাথী বিক্রেতা',
  'patshathi seller': 'পাটসাথী বিক্রেতা',
  'patsathi trader': 'পাটসাথী ব্যবসায়ী',
  'patshathi trader': 'পাটসাথী ব্যবসায়ী',
  'patsathi platform': 'পাটসাথী প্ল্যাটফর্ম',
  'patshathi platform': 'পাটসাথী প্ল্যাটফর্ম',
  'anonymous farmer': 'নামহীন কৃষক',
};

const VARIETY_LABELS_BN: Record<string, string> = {
  Tossa: 'তোষা',
  'White/Deshi': 'সাদা/দেশি',
};

const PRODUCT_CATEGORY_LABELS_BN: Record<string, string> = {
  Fashion: 'ফ্যাশন',
  'Home Décor': 'গৃহসজ্জা',
  Furniture: 'আসবাবপত্র',
  Packaging: 'প্যাকেজিং',
  Lifestyle: 'জীবনধারা',
  Innovative: 'উদ্ভাবনী',
};

export function formatDistrict(district: string | undefined | null, lang: LanguageCode): string {
  if (!district) return '';
  if (lang === 'bn') {
    return DISTRICT_LABELS_BN[district.trim()] ?? district;
  }
  return district;
}

export function localizeSystemIdentity(name: string | undefined | null, lang: LanguageCode): string {
  const clean = (name ?? '').trim();
  if (!clean) {
    return lang === 'bn' ? 'পাটসাথী কৃষক' : 'PatSathi Farmer';
  }
  if (lang === 'bn') {
    const mapped = SYSTEM_IDENTITY_LABELS_BN[clean.toLowerCase()];
    if (mapped) return mapped;
  }
  return clean;
}

export function formatVariety(variety: string, lang: LanguageCode): string {
  if (lang === 'bn') {
    return VARIETY_LABELS_BN[variety] ?? variety;
  }
  return variety;
}

export function formatProductCategory(category: string, lang: LanguageCode): string {
  if (lang === 'bn') {
    return PRODUCT_CATEGORY_LABELS_BN[category] ?? category;
  }
  return category;
}

export function formatCurrencyBdt(amount: number, lang: LanguageCode): string {
  const locale = lang === 'bn' ? 'bn-BD' : 'en-BD';
  const formatted = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
  }).format(amount);
  return lang === 'bn' ? `৳${formatted}` : `BDT ${formatted}`;
}

export function formatNumber(value: number, lang: LanguageCode, decimals = 1): string {
  const locale = lang === 'bn' ? 'bn-BD' : 'en-BD';
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatDate(isoDate: string, lang: LanguageCode): string {
  if (!isoDate) return '—';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  const locale = lang === 'bn' ? 'bn-BD' : 'en-GB';
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function createSampleImagesSvg(label: string, tone: 'golden' | 'pale' | 'dark' = 'golden'): string {
  const bg = tone === 'golden' ? '#E9D39D' : tone === 'pale' ? '#EFE9D8' : '#C9B37D';
  const line = tone === 'golden' ? '#9C6D1E' : tone === 'pale' ? '#8C7A5B' : '#6D5529';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420">
    <rect width="640" height="420" fill="${bg}"/>
    <g stroke="${line}" stroke-width="3" opacity="0.55">
      <path d="M40 80 Q 320 60 600 95" fill="none"/>
      <path d="M40 120 Q 320 105 600 135" fill="none"/>
      <path d="M40 160 Q 320 145 600 175" fill="none"/>
      <path d="M40 200 Q 320 185 600 215" fill="none"/>
      <path d="M40 240 Q 320 225 600 255" fill="none"/>
      <path d="M40 280 Q 320 265 600 295" fill="none"/>
      <path d="M40 320 Q 320 305 600 335" fill="none"/>
    </g>
    <rect x="24" y="344" width="592" height="52" rx="10" fill="#12372A" opacity="0.88"/>
    <text x="44" y="376" fill="#FBF9F4" font-family="Inter, sans-serif" font-size="18" font-weight="600">${label}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function createProductSvg(title: string, category: string, accent = '#1F6B45'): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480">
    <rect width="640" height="480" fill="#F6EBD3"/>
    <circle cx="520" cy="100" r="140" fill="#E3F1E8" opacity="0.85"/>
    <rect x="80" y="70" width="480" height="270" rx="24" fill="#FFFFFF" stroke="#C8962E" stroke-width="2"/>
    <path d="M220 240 L260 150 L380 150 L420 240 Z" fill="#E9D39D" stroke="${accent}" stroke-width="4"/>
    <path d="M285 150 C285 110, 355 110, 355 150" fill="none" stroke="${accent}" stroke-width="6"/>
    <rect x="80" y="364" width="210" height="36" rx="18" fill="${accent}"/>
    <text x="185" y="388" text-anchor="middle" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="15" font-weight="600">${category}</text>
    <text x="84" y="438" fill="#12372A" font-family="Inter, sans-serif" font-size="22" font-weight="700">${title.slice(0, 34)}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
