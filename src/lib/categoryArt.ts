import type { SchemeCategory, SchemeLevel } from '../types';

export type PosterTemplateId = 'classic' | 'editorial_split' | 'heritage_arch' | 'bold_flyer';

export interface PosterPalette {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  tint: string;
  border: string;
  ink: string;
  swatchClass: string;
}

export const POSTER_PALETTES: PosterPalette[] = [
  {
    id: 'forest-teal',
    name: 'Forest Teal',
    primary: '#0F766E',
    secondary: '#115E59',
    accent: '#14B8A6',
    tint: '#F0FDFA',
    border: '#99F6E4',
    ink: '#042F2E',
    swatchClass: 'bg-[#0F766E]',
  },
  {
    id: 'deep-lapis',
    name: 'Deep Lapis',
    primary: '#1E3A8A',
    secondary: '#1E40AF',
    accent: '#3B82F6',
    tint: '#EFF6FF',
    border: '#BFDBFE',
    ink: '#172554',
    swatchClass: 'bg-[#1E3A8A]',
  },
  {
    id: 'madras-maroon',
    name: 'Madras Maroon',
    primary: '#881337',
    secondary: '#9F1239',
    accent: '#E11D48',
    tint: '#FFF1F2',
    border: '#FECDD3',
    ink: '#4C0519',
    swatchClass: 'bg-[#881337]',
  },
  {
    id: 'heritage-bronze',
    name: 'Heritage Bronze',
    primary: '#78350F',
    secondary: '#92400E',
    accent: '#D97706',
    tint: '#FFFBEB',
    border: '#FDE68A',
    ink: '#451A03',
    swatchClass: 'bg-[#78350F]',
  },
  {
    id: 'banyan-sage',
    name: 'Banyan Sage',
    primary: '#14532D',
    secondary: '#166534',
    accent: '#22C55E',
    tint: '#F0FDF4',
    border: '#BBF7D0',
    ink: '#052E16',
    swatchClass: 'bg-[#14532D]',
  },
  {
    id: 'slate-ink',
    name: 'Slate Ink',
    primary: '#0F172A',
    secondary: '#1E293B',
    accent: '#475569',
    tint: '#F1F5F9',
    border: '#CBD5E1',
    ink: '#020617',
    swatchClass: 'bg-[#0F172A]',
  },
];

export interface PosterTemplateMeta {
  id: PosterTemplateId;
  nameEn: string;
  nameTa: string;
  descEn: string;
  descTa: string;
}

export const POSTER_TEMPLATES: PosterTemplateMeta[] = [
  {
    id: 'classic',
    nameEn: 'Classic Notice',
    nameTa: 'வழக்கமான அறிவிப்பு',
    descEn: 'Framed civic header & checklist',
    descTa: 'சட்டகத் தலைப்பு & ஆவணப் பட்டியல்',
  },
  {
    id: 'editorial_split',
    nameEn: 'Editorial Split',
    nameTa: 'இருபக்க வடிவம்',
    descEn: 'Solid emblem rail & clean copy',
    descTa: 'சின்னப் பட்டை & தெளிவான விவரம்',
  },
  {
    id: 'heritage_arch',
    nameEn: 'Heritage Arch',
    nameTa: 'மரபு வளைவு அட்டை',
    descEn: 'Tamil Nadu arch pavilion & band',
    descTa: 'தமிழ்நாடு வளைவு & மைய வடிவம்',
  },
  {
    id: 'bold_flyer',
    nameEn: 'Bold Camp Flyer',
    nameTa: 'முகாம் சுவரொட்டி',
    descEn: 'High-contrast benefit spotlight',
    descTa: 'தெளிவான நன்மை சிறப்பம்சம்',
  },
];

export interface CategoryTheme {
  swatchClass: string;
  bannerBg: string;
  bannerBorder: string;
  accentText: string;
  benefitSurface: string;
  motifPrimary: string;
  motifSecondary: string;
  motifSoft: string;
  motifLine: string;
}

export const CATEGORY_THEMES: Record<SchemeCategory, CategoryTheme> = {
  Education: {
    swatchClass: 'bg-teal-700 dark:bg-teal-400',
    bannerBg: 'bg-[#EDF7F6] dark:bg-[#0B2222]',
    bannerBorder: 'border-teal-200/70 dark:border-teal-900/70',
    accentText: 'text-teal-800 dark:text-teal-300',
    benefitSurface: 'bg-teal-50/75 dark:bg-teal-950/40 border-teal-200/70 dark:border-teal-900/70',
    motifPrimary: 'text-teal-800 dark:text-teal-300',
    motifSecondary: 'text-teal-600 dark:text-teal-500',
    motifSoft: 'text-teal-200/80 dark:text-teal-900/70',
    motifLine: 'text-teal-700/20 dark:text-teal-300/15',
  },
  Health: {
    swatchClass: 'bg-emerald-700 dark:bg-emerald-400',
    bannerBg: 'bg-[#ECF7F1] dark:bg-[#0A2218]',
    bannerBorder: 'border-emerald-200/70 dark:border-emerald-900/70',
    accentText: 'text-emerald-800 dark:text-emerald-300',
    benefitSurface: 'bg-emerald-50/75 dark:bg-emerald-950/40 border-emerald-200/70 dark:border-emerald-900/70',
    motifPrimary: 'text-emerald-800 dark:text-emerald-300',
    motifSecondary: 'text-emerald-600 dark:text-emerald-500',
    motifSoft: 'text-emerald-200/80 dark:text-emerald-900/70',
    motifLine: 'text-emerald-700/20 dark:text-emerald-300/15',
  },
  Agriculture: {
    swatchClass: 'bg-green-800 dark:bg-green-400',
    bannerBg: 'bg-[#F0F6EC] dark:bg-[#0F2212]',
    bannerBorder: 'border-green-200/80 dark:border-green-900/70',
    accentText: 'text-green-900 dark:text-green-300',
    benefitSurface: 'bg-green-50/75 dark:bg-green-950/40 border-green-200/80 dark:border-green-900/70',
    motifPrimary: 'text-green-800 dark:text-green-300',
    motifSecondary: 'text-amber-600 dark:text-amber-400',
    motifSoft: 'text-green-200/80 dark:text-green-900/70',
    motifLine: 'text-green-800/20 dark:text-green-300/15',
  },
  Housing: {
    swatchClass: 'bg-blue-900 dark:bg-blue-400',
    bannerBg: 'bg-[#EEF3FA] dark:bg-[#0D1A30]',
    bannerBorder: 'border-blue-200/70 dark:border-blue-900/70',
    accentText: 'text-blue-900 dark:text-blue-300',
    benefitSurface: 'bg-blue-50/75 dark:bg-blue-950/40 border-blue-200/70 dark:border-blue-900/70',
    motifPrimary: 'text-blue-900 dark:text-blue-300',
    motifSecondary: 'text-blue-600 dark:text-blue-400',
    motifSoft: 'text-blue-200/80 dark:text-blue-900/70',
    motifLine: 'text-blue-800/20 dark:text-blue-300/15',
  },
  Pension: {
    swatchClass: 'bg-amber-800 dark:bg-amber-400',
    bannerBg: 'bg-[#F8F3EA] dark:bg-[#22190C]',
    bannerBorder: 'border-amber-200/80 dark:border-amber-900/70',
    accentText: 'text-amber-900 dark:text-amber-300',
    benefitSurface: 'bg-amber-50/75 dark:bg-amber-950/40 border-amber-200/80 dark:border-amber-900/70',
    motifPrimary: 'text-amber-900 dark:text-amber-300',
    motifSecondary: 'text-amber-600 dark:text-amber-400',
    motifSoft: 'text-amber-200/80 dark:text-amber-900/70',
    motifLine: 'text-amber-800/20 dark:text-amber-300/15',
  },
  Women: {
    swatchClass: 'bg-rose-900 dark:bg-rose-400',
    bannerBg: 'bg-[#F9EFF2] dark:bg-[#240E16]',
    bannerBorder: 'border-rose-200/80 dark:border-rose-900/70',
    accentText: 'text-rose-900 dark:text-rose-300',
    benefitSurface: 'bg-rose-50/75 dark:bg-rose-950/40 border-rose-200/80 dark:border-rose-900/70',
    motifPrimary: 'text-rose-900 dark:text-rose-300',
    motifSecondary: 'text-rose-600 dark:text-rose-400',
    motifSoft: 'text-rose-200/80 dark:text-rose-900/70',
    motifLine: 'text-rose-900/20 dark:text-rose-300/15',
  },
  Business: {
    swatchClass: 'bg-slate-800 dark:bg-slate-300',
    bannerBg: 'bg-[#EFF2F6] dark:bg-[#111926]',
    bannerBorder: 'border-slate-300/70 dark:border-slate-800',
    accentText: 'text-slate-900 dark:text-slate-200',
    benefitSurface: 'bg-slate-100/80 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700',
    motifPrimary: 'text-slate-800 dark:text-slate-200',
    motifSecondary: 'text-teal-700 dark:text-teal-400',
    motifSoft: 'text-slate-300/80 dark:text-slate-800',
    motifLine: 'text-slate-700/20 dark:text-slate-300/15',
  },
};

export interface EmblemColors {
  primary: string;
  secondary: string;
  soft: string;
  paper: string;
}

/**
 * Pure geometric SVG markup (0..120 x 0..120 coordinate space) embedded as an editable
 * vector <g> layer inside Poster Studio templates.
 */
export function getCategoryEmblemSvg(category: SchemeCategory, c: EmblemColors): string {
  switch (category) {
    case 'Education':
      return `
      <path d="M22 98 V56 C22 33 39 18 60 12 C81 18 98 33 98 56 V98 Z" fill="${c.soft}" opacity="0.55" />
      <path d="M30 98 V58 C30 40 43 27 60 22 C77 27 90 40 90 58 V98" fill="none" stroke="${c.primary}" stroke-width="2" />
      <circle cx="60" cy="48" r="10" fill="${c.secondary}" />
      <line x1="60" y1="29" x2="60" y2="34" stroke="${c.primary}" stroke-width="2" stroke-linecap="round" />
      <line x1="45" y1="36" x2="49" y2="39" stroke="${c.primary}" stroke-width="2" stroke-linecap="round" />
      <line x1="75" y1="36" x2="71" y2="39" stroke="${c.primary}" stroke-width="2" stroke-linecap="round" />
      <path d="M24 68 C38 64 51 67 60 74 C69 67 82 64 96 68 V96 C82 91 69 93 60 100 C51 93 38 91 24 96 Z" fill="${c.paper}" stroke="${c.primary}" stroke-width="2.5" stroke-linejoin="round" />
      <line x1="60" y1="74" x2="60" y2="100" stroke="${c.primary}" stroke-width="2.5" />
      <line x1="33" y1="77" x2="51" y2="80" stroke="${c.secondary}" stroke-width="2" stroke-linecap="round" />
      <line x1="33" y1="85" x2="51" y2="88" stroke="${c.secondary}" stroke-width="2" stroke-linecap="round" />
      <line x1="87" y1="77" x2="69" y2="80" stroke="${c.secondary}" stroke-width="2" stroke-linecap="round" />
      <line x1="87" y1="85" x2="69" y2="88" stroke="${c.secondary}" stroke-width="2" stroke-linecap="round" />`;
    case 'Health':
      return `
      <circle cx="60" cy="60" r="46" fill="${c.soft}" opacity="0.55" />
      <circle cx="60" cy="60" r="38" fill="none" stroke="${c.primary}" stroke-width="1.5" stroke-dasharray="4 4" />
      <path d="M60 18 L92 31 V58 C92 79 78 95 60 104 C42 95 28 79 28 58 V31 Z" fill="${c.paper}" stroke="${c.primary}" stroke-width="2.5" stroke-linejoin="round" />
      <rect x="52" y="38" width="16" height="44" rx="2" fill="${c.primary}" />
      <rect x="38" y="52" width="44" height="16" rx="2" fill="${c.primary}" />
      <circle cx="60" cy="60" r="4" fill="${c.paper}" />`;
    case 'Agriculture':
      return `
      <circle cx="60" cy="44" r="22" fill="${c.secondary}" opacity="0.32" />
      <circle cx="60" cy="44" r="13" fill="${c.secondary}" />
      <path d="M12 78 C36 68 84 68 108 78 V104 H12 Z" fill="${c.soft}" />
      <path d="M12 88 C42 78 78 82 108 74 V104 H12 Z" fill="${c.primary}" opacity="0.88" />
      <path d="M60 98 V40" stroke="${c.paper}" stroke-width="3" stroke-linecap="round" />
      <path d="M60 72 C48 68 42 58 46 48 C56 50 61 60 60 72 Z" fill="${c.primary}" stroke="${c.paper}" stroke-width="1.5" />
      <path d="M60 64 C72 60 78 50 74 40 C64 42 59 52 60 64 Z" fill="${c.primary}" stroke="${c.paper}" stroke-width="1.5" />
      <path d="M60 52 C51 47 48 37 53 29 C61 33 63 42 60 52 Z" fill="${c.secondary}" />`;
    case 'Housing':
      return `
      <circle cx="88" cy="32" r="12" fill="${c.secondary}" opacity="0.45" />
      <rect x="14" y="96" width="92" height="6" rx="2" fill="${c.primary}" />
      <rect x="26" y="54" width="68" height="42" fill="${c.paper}" stroke="${c.primary}" stroke-width="2.5" />
      <polygon points="16,58 60,22 104,58" fill="${c.primary}" />
      <polygon points="32,54 60,31 88,54" fill="${c.soft}" opacity="0.55" />
      <path d="M48 96 V72 C48 64 53 60 60 60 C67 60 72 64 72 72 V96 Z" fill="${c.secondary}" />
      <rect x="34" y="66" width="9" height="12" rx="1" fill="${c.soft}" stroke="${c.primary}" stroke-width="1.5" />
      <rect x="77" y="66" width="9" height="12" rx="1" fill="${c.soft}" stroke="${c.primary}" stroke-width="1.5" />
      <polygon points="60,40 65,45 60,50 55,45" fill="${c.primary}" />`;
    case 'Pension':
      return `
      <path d="M22 100 V54 C22 30 39 14 60 14 C81 14 98 30 98 54 V100 Z" fill="${c.soft}" opacity="0.6" />
      <path d="M32 100 V56 C32 37 44 24 60 24 C76 24 88 37 88 56 V100" fill="${c.paper}" stroke="${c.primary}" stroke-width="2" />
      <path d="M60 32 C66 40 67 47 60 52 C53 47 54 40 60 32 Z" fill="${c.secondary}" />
      <path d="M42 54 H78 C75 63 68 67 60 67 C52 67 45 63 42 54 Z" fill="${c.primary}" />
      <rect x="56" y="67" width="8" height="22" fill="${c.primary}" />
      <path d="M40 96 C40 90 48 88 60 88 C72 88 80 90 80 96 Z" fill="${c.primary}" />
      <line x1="20" y1="100" x2="100" y2="100" stroke="${c.primary}" stroke-width="2.5" stroke-linecap="round" />`;
    case 'Women':
      return `
      <circle cx="60" cy="60" r="44" fill="${c.soft}" opacity="0.55" />
      <path d="M60 22 C70 36 70 54 60 68 C50 54 50 36 60 22 Z" fill="${c.primary}" />
      <path d="M34 38 C49 42 58 55 57 70 C42 66 33 53 34 38 Z" fill="${c.secondary}" opacity="0.88" />
      <path d="M86 38 C71 42 62 55 63 70 C78 66 87 53 86 38 Z" fill="${c.secondary}" opacity="0.88" />
      <path d="M22 64 C37 60 50 66 56 78 C41 81 28 75 22 64 Z" fill="${c.primary}" opacity="0.72" />
      <path d="M98 64 C83 60 70 66 64 78 C79 81 92 75 98 64 Z" fill="${c.primary}" opacity="0.72" />
      <path d="M28 84 H92" stroke="${c.primary}" stroke-width="2.5" stroke-linecap="round" />
      <polygon points="60,88 66,94 60,100 54,94" fill="${c.secondary}" />
      <polygon points="44,91 48,94 44,97 40,94" fill="${c.primary}" />
      <polygon points="76,91 80,94 76,97 72,94" fill="${c.primary}" />`;
    case 'Business':
    default:
      return `
      <circle cx="60" cy="60" r="44" fill="${c.soft}" opacity="0.55" />
      <line x1="20" y1="94" x2="100" y2="94" stroke="${c.primary}" stroke-width="2.5" stroke-linecap="round" />
      <rect x="26" y="66" width="16" height="28" rx="2" fill="${c.paper}" stroke="${c.primary}" stroke-width="2" />
      <rect x="52" y="48" width="16" height="46" rx="2" fill="${c.secondary}" />
      <rect x="78" y="30" width="16" height="64" rx="2" fill="${c.primary}" />
      <polyline points="26,52 52,36 74,22" fill="none" stroke="${c.primary}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
      <polyline points="66,22 74,22 74,30" fill="none" stroke="${c.primary}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />`;
  }
}

/**
 * Subtle geometric origin crest (0..64 x 0..64):
 * - Tamil Nadu: symmetrical stepped Dravidian gopuram silhouette
 * - Central India: 12-spoke civic sunwheel silhouette
 */
export function getOriginCrestSvg(level: SchemeLevel, stroke: string): string {
  if (level === 'state') {
    return `
    <path d="M12 56 H52 L48 44 H16 Z" fill="none" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round" />
    <path d="M18 44 L21 33 H43 L46 44" fill="none" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round" />
    <path d="M23 33 L26 23 H38 L41 33" fill="none" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round" />
    <path d="M28 23 C28 17 36 17 36 23" fill="none" stroke="${stroke}" stroke-width="1.8" />
    <line x1="32" y1="12" x2="32" y2="18" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" />
    <line x1="27" y1="56" x2="27" y2="48" stroke="${stroke}" stroke-width="1.6" />
    <line x1="37" y1="56" x2="37" y2="48" stroke="${stroke}" stroke-width="1.6" />`;
  }
  const spokes: string[] = [];
  for (let i = 0; i < 12; i++) {
    const rad = (i * Math.PI) / 6;
    const x1 = (32 + Math.cos(rad) * 5).toFixed(1);
    const y1 = (32 + Math.sin(rad) * 5).toFixed(1);
    const x2 = (32 + Math.cos(rad) * 20).toFixed(1);
    const y2 = (32 + Math.sin(rad) * 20).toFixed(1);
    spokes.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="1.4" />`);
  }
  return `
    <circle cx="32" cy="32" r="21" fill="none" stroke="${stroke}" stroke-width="1.8" />
    <circle cx="32" cy="32" r="4.5" fill="none" stroke="${stroke}" stroke-width="1.6" />
    ${spokes.join('\n    ')}`;
}
