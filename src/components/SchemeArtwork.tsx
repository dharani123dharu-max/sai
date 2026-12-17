import { useState } from 'react';
import type { SchemeCategory, SchemeLevel } from '../types';
import { CATEGORY_THEMES, type PosterTemplateId } from '../lib/categoryArt';

function CategoryEmblemPaths({ category }: { category: SchemeCategory }) {
  const theme = CATEGORY_THEMES[category];
  switch (category) {
    case 'Education':
      return (
        <>
          <path
            d="M22 98 V56 C22 33 39 18 60 12 C81 18 98 33 98 56 V98 Z"
            className={`fill-current ${theme.motifSoft}`}
          />
          <path
            d="M30 98 V58 C30 40 43 27 60 22 C77 27 90 40 90 58 V98"
            fill="none"
            strokeWidth="2"
            className={`stroke-current ${theme.motifPrimary}`}
          />
          <circle cx="60" cy="48" r="9.5" className={`fill-current ${theme.motifSecondary}`} />
          <g strokeWidth="2" strokeLinecap="round" className={`stroke-current ${theme.motifPrimary}`}>
            <line x1="60" y1="29" x2="60" y2="34" />
            <line x1="45" y1="36" x2="49" y2="39" />
            <line x1="75" y1="36" x2="71" y2="39" />
          </g>
          <path
            d="M24 68 C38 64 51 67 60 74 C69 67 82 64 96 68 V96 C82 91 69 93 60 100 C51 93 38 91 24 96 Z"
            strokeWidth="2.4"
            strokeLinejoin="round"
            className={`fill-white dark:fill-slate-950 stroke-current ${theme.motifPrimary}`}
          />
          <line x1="60" y1="74" x2="60" y2="100" strokeWidth="2.2" className={`stroke-current ${theme.motifPrimary}`} />
          <g strokeWidth="1.9" strokeLinecap="round" className={`stroke-current ${theme.motifSecondary}`}>
            <line x1="33" y1="77" x2="51" y2="80" />
            <line x1="33" y1="85" x2="51" y2="88" />
            <line x1="87" y1="77" x2="69" y2="80" />
            <line x1="87" y1="85" x2="69" y2="88" />
          </g>
        </>
      );
    case 'Health':
      return (
        <>
          <circle cx="60" cy="60" r="45" className={`fill-current ${theme.motifSoft}`} />
          <circle
            cx="60"
            cy="60"
            r="37"
            fill="none"
            strokeWidth="1.5"
            strokeDasharray="4 4"
            className={`stroke-current ${theme.motifPrimary}`}
          />
          <path
            d="M60 18 L92 31 V58 C92 79 78 95 60 104 C42 95 28 79 28 58 V31 Z"
            strokeWidth="2.4"
            strokeLinejoin="round"
            className={`fill-white dark:fill-slate-950 stroke-current ${theme.motifPrimary}`}
          />
          <rect x="52" y="38" width="16" height="44" rx="2" className={`fill-current ${theme.motifPrimary}`} />
          <rect x="38" y="52" width="44" height="16" rx="2" className={`fill-current ${theme.motifPrimary}`} />
          <circle cx="60" cy="60" r="4" className="fill-white dark:fill-slate-950" />
        </>
      );
    case 'Agriculture':
      return (
        <>
          <circle cx="60" cy="44" r="22" className={`fill-current opacity-30 ${theme.motifSecondary}`} />
          <circle cx="60" cy="44" r="12" className={`fill-current ${theme.motifSecondary}`} />
          <path d="M12 78 C36 68 84 68 108 78 V104 H12 Z" className={`fill-current ${theme.motifSoft}`} />
          <path d="M12 88 C42 78 78 82 108 74 V104 H12 Z" className={`fill-current ${theme.motifPrimary}`} />
          <path
            d="M60 98 V40"
            strokeWidth="2.8"
            strokeLinecap="round"
            className="stroke-white dark:stroke-slate-950"
          />
          <path
            d="M60 72 C48 68 42 58 46 48 C56 50 61 60 60 72 Z"
            strokeWidth="1.5"
            className={`fill-current stroke-white dark:stroke-slate-950 ${theme.motifPrimary}`}
          />
          <path
            d="M60 64 C72 60 78 50 74 40 C64 42 59 52 60 64 Z"
            strokeWidth="1.5"
            className={`fill-current stroke-white dark:stroke-slate-950 ${theme.motifPrimary}`}
          />
          <path d="M60 52 C51 47 48 37 53 29 C61 33 63 42 60 52 Z" className={`fill-current ${theme.motifSecondary}`} />
        </>
      );
    case 'Housing':
      return (
        <>
          <circle cx="88" cy="30" r="11" className={`fill-current opacity-45 ${theme.motifSecondary}`} />
          <rect x="14" y="96" width="92" height="5.5" rx="2" className={`fill-current ${theme.motifPrimary}`} />
          <rect
            x="26"
            y="54"
            width="68"
            height="42"
            strokeWidth="2.4"
            className={`fill-white dark:fill-slate-950 stroke-current ${theme.motifPrimary}`}
          />
          <polygon points="16,58 60,22 104,58" className={`fill-current ${theme.motifPrimary}`} />
          <polygon points="32,54 60,31 88,54" className={`fill-current opacity-70 ${theme.motifSoft}`} />
          <path
            d="M48 96 V72 C48 64 53 60 60 60 C67 60 72 64 72 72 V96 Z"
            className={`fill-current ${theme.motifSecondary}`}
          />
          <rect x="34" y="66" width="9" height="12" rx="1" strokeWidth="1.5" className={`fill-current stroke-current ${theme.motifSoft}`} />
          <rect x="77" y="66" width="9" height="12" rx="1" strokeWidth="1.5" className={`fill-current stroke-current ${theme.motifSoft}`} />
          <polygon points="60,40 65,45 60,50 55,45" className={`fill-current ${theme.motifPrimary}`} />
        </>
      );
    case 'Pension':
      return (
        <>
          <path
            d="M22 100 V54 C22 30 39 14 60 14 C81 14 98 30 98 54 V100 Z"
            className={`fill-current ${theme.motifSoft}`}
          />
          <path
            d="M32 100 V56 C32 37 44 24 60 24 C76 24 88 37 88 56 V100"
            strokeWidth="2"
            className={`fill-white dark:fill-slate-950 stroke-current ${theme.motifPrimary}`}
          />
          <path d="M60 32 C66 40 67 47 60 52 C53 47 54 40 60 32 Z" className={`fill-current ${theme.motifSecondary}`} />
          <path
            d="M42 54 H78 C75 63 68 67 60 67 C52 67 45 63 42 54 Z"
            className={`fill-current ${theme.motifPrimary}`}
          />
          <rect x="56" y="67" width="8" height="22" className={`fill-current ${theme.motifPrimary}`} />
          <path
            d="M40 96 C40 90 48 88 60 88 C72 88 80 90 80 96 Z"
            className={`fill-current ${theme.motifPrimary}`}
          />
          <line x1="20" y1="100" x2="100" y2="100" strokeWidth="2.4" strokeLinecap="round" className={`stroke-current ${theme.motifPrimary}`} />
        </>
      );
    case 'Women':
      return (
        <>
          <circle cx="60" cy="60" r="44" className={`fill-current ${theme.motifSoft}`} />
          <path d="M60 22 C70 36 70 54 60 68 C50 54 50 36 60 22 Z" className={`fill-current ${theme.motifPrimary}`} />
          <path d="M34 38 C49 42 58 55 57 70 C42 66 33 53 34 38 Z" className={`fill-current opacity-85 ${theme.motifSecondary}`} />
          <path d="M86 38 C71 42 62 55 63 70 C78 66 87 53 86 38 Z" className={`fill-current opacity-85 ${theme.motifSecondary}`} />
          <path d="M22 64 C37 60 50 66 56 78 C41 81 28 75 22 64 Z" className={`fill-current opacity-70 ${theme.motifPrimary}`} />
          <path d="M98 64 C83 60 70 66 64 78 C79 81 92 75 98 64 Z" className={`fill-current opacity-70 ${theme.motifPrimary}`} />
          <line x1="28" y1="84" x2="92" y2="84" strokeWidth="2.4" strokeLinecap="round" className={`stroke-current ${theme.motifPrimary}`} />
          <polygon points="60,88 66,94 60,100 54,94" className={`fill-current ${theme.motifSecondary}`} />
          <polygon points="44,91 48,94 44,97 40,94" className={`fill-current ${theme.motifPrimary}`} />
          <polygon points="76,91 80,94 76,97 72,94" className={`fill-current ${theme.motifPrimary}`} />
        </>
      );
    case 'Business':
    default:
      return (
        <>
          <circle cx="60" cy="60" r="44" className={`fill-current ${theme.motifSoft}`} />
          <line x1="20" y1="94" x2="100" y2="94" strokeWidth="2.4" strokeLinecap="round" className={`stroke-current ${theme.motifPrimary}`} />
          <rect
            x="26"
            y="66"
            width="16"
            height="28"
            rx="2"
            strokeWidth="2"
            className={`fill-white dark:fill-slate-950 stroke-current ${theme.motifPrimary}`}
          />
          <rect x="52" y="48" width="16" height="46" rx="2" className={`fill-current ${theme.motifSecondary}`} />
          <rect x="78" y="30" width="16" height="64" rx="2" className={`fill-current ${theme.motifPrimary}`} />
          <polyline
            points="26,52 52,36 74,22"
            fill="none"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`stroke-current ${theme.motifPrimary}`}
          />
          <polyline
            points="66,22 74,22 74,30"
            fill="none"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`stroke-current ${theme.motifPrimary}`}
          />
        </>
      );
  }
}

function OriginCrest({ level }: { level: SchemeLevel }) {
  if (level === 'state') {
    return (
      <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
        <path d="M12 56 H52 L48 44 H16 Z" />
        <path d="M18 44 L21 33 H43 L46 44" />
        <path d="M23 33 L26 23 H38 L41 33" />
        <path d="M28 23 C28 17 36 17 36 23" />
        <line x1="32" y1="12" x2="32" y2="18" strokeLinecap="round" />
      </g>
    );
  }
  const spokes = Array.from({ length: 12 }, (_, i) => {
    const rad = (i * Math.PI) / 6;
    return {
      x1: 32 + Math.cos(rad) * 5,
      y1: 32 + Math.sin(rad) * 5,
      x2: 32 + Math.cos(rad) * 20,
      y2: 32 + Math.sin(rad) * 20,
    };
  });
  return (
    <g fill="none" stroke="currentColor">
      <circle cx="32" cy="32" r="20" strokeWidth="1.5" />
      <circle cx="32" cy="32" r="4.5" strokeWidth="1.4" />
      {spokes.map((s, idx) => (
        <line key={idx} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} strokeWidth="1.2" />
      ))}
    </g>
  );
}

interface SchemeArtworkProps {
  category: SchemeCategory;
  level: SchemeLevel;
  variant?: 'banner' | 'thumb' | 'wide';
  className?: string;
}

export function SchemeArtwork({
  category,
  level,
  variant = 'banner',
  className = '',
}: SchemeArtworkProps) {
  const theme = CATEGORY_THEMES[category];

  if (variant === 'thumb') {
    return (
      <div
        aria-hidden="true"
        className={`relative overflow-hidden border ${theme.bannerBg} ${theme.bannerBorder} flex items-center justify-center shrink-0 ${className}`}
      >
        <svg viewBox="0 0 120 120" className="w-[78%] h-[78%]">
          <CategoryEmblemPaths category={category} />
        </svg>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`relative overflow-hidden border-b ${theme.bannerBg} ${theme.bannerBorder} ${className}`}
    >
      {/* Subtle architectural concentric arches & hairline grid */}
      <svg
        viewBox="0 0 400 140"
        preserveAspectRatio="xMidYMid slice"
        className={`absolute inset-0 w-full h-full ${theme.motifLine}`}
      >
        <line x1="0" y1="35" x2="400" y2="35" stroke="currentColor" strokeWidth="1" />
        <line x1="0" y1="105" x2="400" y2="105" stroke="currentColor" strokeWidth="1" />
        <circle cx="200" cy="70" r="56" fill="none" stroke="currentColor" strokeWidth="1" />
        <circle cx="200" cy="70" r="88" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="3 5" />
        <path d="M44 140 V68 C44 42 64 24 88 24 C112 24 132 42 132 68 V140" fill="none" stroke="currentColor" strokeWidth="1" />
        <path d="M268 140 V68 C268 42 288 24 312 24 C336 24 356 42 356 68 V140" fill="none" stroke="currentColor" strokeWidth="1" />
        <polygon points="88,62 96,70 88,78 80,70" fill="none" stroke="currentColor" strokeWidth="1" />
        <polygon points="312,62 320,70 312,78 304,70" fill="none" stroke="currentColor" strokeWidth="1" />
      </svg>

      {/* Delicate Tamil Nadu / Central geometric crest */}
      <svg
        viewBox="0 0 64 64"
        className={`absolute left-4 top-1/2 -translate-y-1/2 ${
          variant === 'wide' ? 'w-12 h-12' : 'w-10 h-10'
        } opacity-30 ${theme.motifPrimary}`}
      >
        <OriginCrest level={level} />
      </svg>

      {/* Mirror diamond kolam mark on right */}
      <svg
        viewBox="0 0 40 40"
        className={`absolute right-5 top-1/2 -translate-y-1/2 w-8 h-8 opacity-30 ${theme.motifPrimary}`}
      >
        <polygon points="20,4 36,20 20,36 4,20" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <polygon points="20,11 29,20 20,29 11,20" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="20" cy="20" r="2.2" fill="currentColor" />
      </svg>

      {/* Centered gallery emblem */}
      <div className="relative z-10 h-full w-full flex items-center justify-center transition-transform duration-200 ease-out group-hover:scale-[1.04]">
        <svg
          viewBox="0 0 120 120"
          className={variant === 'wide' ? 'w-28 h-28' : 'w-24 h-24'}
        >
          <CategoryEmblemPaths category={category} />
        </svg>
      </div>
    </div>
  );
}

/** Single governing geometric divider motif propagated across sections & footer. */
export function CivicDivider({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`flex items-center gap-3 ${className}`}>
      <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
      <svg viewBox="0 0 28 12" className="w-7 h-3 text-teal-700/50 dark:text-teal-400/45 shrink-0">
        <polygon points="14,1 19,6 14,11 9,6" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="14" cy="6" r="1.4" fill="currentColor" />
        <circle cx="4" cy="6" r="1" fill="currentColor" />
        <circle cx="24" cy="6" r="1" fill="currentColor" />
      </svg>
      <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
    </div>
  );
}

/** Zero-inline-style SVG hairline progress bar for document readiness. */
export function ReadinessBar({ ready, total }: { ready: number; total: number }) {
  const pct = total > 0 ? Math.max(0, Math.min(100, Math.round((ready / total) * 100))) : 0;
  const complete = total > 0 && ready >= total;
  return (
    <svg
      viewBox="0 0 100 4"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="w-full h-1 rounded-xs overflow-hidden block"
    >
      <rect x="0" y="0" width="100" height="4" className="fill-slate-200 dark:fill-slate-800" />
      <rect
        x="0"
        y="0"
        width={pct}
        height="4"
        className={complete ? 'fill-emerald-600 dark:fill-emerald-400' : 'fill-teal-600 dark:fill-teal-400'}
      />
    </svg>
  );
}

/** Crisp layout thumbnail for the Poster Studio 2x2 template selector. */
export function TemplateMiniPreview({ templateId }: { templateId: PosterTemplateId }) {
  switch (templateId) {
    case 'editorial_split':
      return (
        <svg viewBox="0 0 64 80" aria-hidden="true" className="w-10 h-12 shrink-0 rounded-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
          <rect x="0" y="0" width="24" height="80" className="fill-teal-700 dark:fill-teal-500" />
          <circle cx="12" cy="26" r="7" className="fill-white/90" />
          <rect x="5" y="42" width="14" height="3" rx="1" className="fill-white/75" />
          <rect x="5" y="48" width="10" height="2" rx="1" className="fill-white/50" />
          <rect x="30" y="14" width="26" height="4" rx="1" className="fill-slate-800 dark:fill-slate-200" />
          <rect x="30" y="22" width="20" height="3" rx="1" className="fill-slate-400" />
          <rect x="30" y="34" width="26" height="10" rx="1.5" className="fill-teal-100 dark:fill-teal-900" />
          <rect x="30" y="50" width="24" height="2.5" rx="1" className="fill-slate-300 dark:fill-slate-700" />
          <rect x="30" y="56" width="22" height="2.5" rx="1" className="fill-slate-300 dark:fill-slate-700" />
          <rect x="30" y="62" width="18" height="2.5" rx="1" className="fill-slate-300 dark:fill-slate-700" />
        </svg>
      );
    case 'heritage_arch':
      return (
        <svg viewBox="0 0 64 80" aria-hidden="true" className="w-10 h-12 shrink-0 rounded-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
          <rect x="3" y="3" width="58" height="74" fill="none" strokeWidth="1" className="stroke-slate-300 dark:stroke-slate-700" />
          <path d="M16 32 V20 C16 12 23 8 32 8 C41 8 48 12 48 20 V32 Z" className="fill-teal-700 dark:fill-teal-500" />
          <circle cx="32" cy="21" r="5" className="fill-white/90" />
          <rect x="14" y="38" width="36" height="4" rx="1" className="fill-slate-800 dark:fill-slate-200" />
          <rect x="10" y="47" width="44" height="9" rx="1.5" className="fill-teal-100 dark:fill-teal-900" />
          <rect x="12" y="61" width="18" height="2.5" rx="1" className="fill-slate-300 dark:fill-slate-700" />
          <rect x="34" y="61" width="18" height="2.5" rx="1" className="fill-slate-300 dark:fill-slate-700" />
          <rect x="12" y="67" width="16" height="2.5" rx="1" className="fill-slate-300 dark:fill-slate-700" />
          <rect x="34" y="67" width="16" height="2.5" rx="1" className="fill-slate-300 dark:fill-slate-700" />
        </svg>
      );
    case 'bold_flyer':
      return (
        <svg viewBox="0 0 64 80" aria-hidden="true" className="w-10 h-12 shrink-0 rounded-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
          <rect x="6" y="8" width="34" height="5" rx="1" className="fill-slate-900 dark:fill-white" />
          <rect x="6" y="16" width="24" height="3" rx="1" className="fill-slate-400" />
          <rect x="46" y="8" width="12" height="12" rx="2" className="fill-teal-100 dark:fill-teal-900" />
          <rect x="6" y="25" width="52" height="20" rx="2" className="fill-teal-700 dark:fill-teal-500" />
          <rect x="11" y="31" width="26" height="4" rx="1" className="fill-white" />
          <rect x="11" y="38" width="16" height="2.5" rx="1" className="fill-white/70" />
          <rect x="6" y="51" width="52" height="2.5" rx="1" className="fill-slate-300 dark:fill-slate-700" />
          <rect x="6" y="57" width="44" height="2.5" rx="1" className="fill-slate-300 dark:fill-slate-700" />
          <rect x="0" y="67" width="64" height="13" className="fill-slate-900 dark:fill-slate-800" />
        </svg>
      );
    case 'classic':
    default:
      return (
        <svg viewBox="0 0 64 80" aria-hidden="true" className="w-10 h-12 shrink-0 rounded-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
          <rect x="4" y="4" width="56" height="14" rx="1.5" className="fill-teal-700 dark:fill-teal-500" />
          <rect x="9" y="9" width="26" height="3" rx="1" className="fill-white/90" />
          <rect x="8" y="24" width="42" height="4" rx="1" className="fill-slate-800 dark:fill-slate-200" />
          <rect x="8" y="31" width="34" height="2.5" rx="1" className="fill-slate-400" />
          <rect x="8" y="39" width="48" height="10" rx="1.5" className="fill-teal-100 dark:fill-teal-900" />
          <rect x="8" y="54" width="32" height="2.5" rx="1" className="fill-slate-300 dark:fill-slate-700" />
          <rect x="8" y="60" width="28" height="2.5" rx="1" className="fill-slate-300 dark:fill-slate-700" />
          <line x1="8" y1="69" x2="56" y2="69" strokeWidth="1" className="stroke-slate-200 dark:stroke-slate-700" />
          <rect x="8" y="72" width="20" height="2.5" rx="1" className="fill-slate-500" />
        </svg>
      );
  }
}

interface ResilientPhotoProps {
  src: string;
  alt: string;
  className?: string;
  fallbackCategory?: SchemeCategory;
  fallbackLevel?: SchemeLevel;
  loading?: 'eager' | 'lazy';
}

export function ResilientPhoto({
  src,
  alt,
  className = '',
  fallbackCategory = 'Education',
  fallbackLevel = 'state',
  loading = 'eager',
}: ResilientPhotoProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <SchemeArtwork
        category={fallbackCategory}
        level={fallbackLevel}
        variant="wide"
        className={`w-full h-full border-b-0 ${className}`}
      />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
