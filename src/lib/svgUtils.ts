import DOMPurify from 'dompurify';
import type { AspectRatio, Language, Scheme, SchemeCategory, SchemeLevel } from '../types';
import { DOCUMENT_LABELS } from '../i18n/translations';
import { formatInr } from './validation';
import {
  getCategoryEmblemSvg,
  getOriginCrestSvg,
  POSTER_PALETTES,
  type PosterPalette,
  type PosterTemplateId,
} from './categoryArt';

export function sanitizeSvg(rawSvg: string): string {
  const clean = DOMPurify.sanitize(rawSvg, {
    USE_PROFILES: { svg: true },
    FORBID_TAGS: ['script', 'foreignObject', 'iframe', 'object', 'embed', 'animate', 'set'],
    FORBID_ATTR: ['onload', 'onerror', 'onclick', 'onmouseover', 'onfocus', 'onblur'],
  });
  return clean.trim();
}

export function getDimensionsForRatio(ratio: AspectRatio): { width: number; height: number } {
  switch (ratio) {
    case '1:1':
      return { width: 800, height: 800 };
    case '4:3':
      return { width: 960, height: 720 };
    case '16:9':
      return { width: 1280, height: 720 };
    case '9:16':
      return { width: 720, height: 1280 };
    case '3:4':
    default:
      return { width: 750, height: 1000 };
  }
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapLines(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= maxChars) {
      current = next;
    } else {
      if (current) lines.push(current);
      if (lines.length >= maxLines) {
        current = '';
        break;
      }
      current = word;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

interface PosterCopy {
  title: string;
  kicker: string;
  benefit: string;
  benefitLabel: string;
  summary: string;
  rulesLine: string;
  checklistHeading: string;
  docs: string[];
  helpline: string;
  portal: string;
  footerTag: string;
  category: SchemeCategory;
  level: SchemeLevel;
}

function extractCopy(scheme: Scheme | null, lang: Language): PosterCopy {
  const isTa = lang === 'ta';
  return {
    title: scheme
      ? isTa
        ? scheme.nameTa
        : scheme.nameEn
      : isTa
        ? 'அரசு நலத்திட்ட விழிப்புணர்வு முகாம்'
        : 'Government Welfare Awareness Drive',
    kicker: scheme
      ? scheme.level === 'state'
        ? `${isTa ? 'தமிழ்நாடு அரசு' : 'Government of Tamil Nadu'} · ${scheme.category}`
        : `${isTa ? 'மத்திய அரசு' : 'Government of India'} · ${scheme.category}`
      : isTa
        ? 'பொது அறிவிப்பு · இ-சேவை மையம்'
        : 'Public Notice · e-Sevai Helpdesk',
    benefit: scheme
      ? isTa
        ? scheme.benefitTa
        : scheme.benefitEn
      : isTa
        ? 'தகுதிச் சரிபார்ப்பு & ஆவண வழிகாட்டல்'
        : 'Free Eligibility Check & Filing Support',
    benefitLabel: isTa ? 'முக்கிய நன்மை' : 'Key Benefit',
    summary: scheme
      ? isTa
        ? scheme.summaryTa
        : scheme.summaryEn
      : isTa
        ? 'உங்கள் பகுதி இ-சேவை மையத்தில் ஆதார் மற்றும் குடும்ப அட்டையுடன் வந்து தகுதியான திட்டங்களை அறிந்துகொள்ளுங்கள்.'
        : 'Visit your local e-Sevai centre with your Aadhaar and ration card to verify eligible welfare schemes and complete registration.',
    rulesLine: scheme
      ? isTa
        ? `வயது: ${scheme.minAge}–${scheme.maxAge} · வருமானம்: ${formatInr(scheme.maxIncome)} வரை`
        : `Age: ${scheme.minAge}–${scheme.maxAge} yrs · Max income: ${formatInr(scheme.maxIncome)} / year`
      : isTa
        ? 'இலவச சேவை · அனைத்து வார்டு மக்களுக்கும்'
        : 'Open to eligible residents · Bring original IDs',
    checklistHeading: isTa ? 'தகுதி மற்றும் ஆவணங்கள்' : 'Eligibility & Documents',
    docs: (scheme?.requiredDocs ?? ['aadhaar', 'ration_card', 'income_cert', 'bank_passbook']).map(
      (d) => (isTa ? DOCUMENT_LABELS[d].ta : DOCUMENT_LABELS[d].en),
    ),
    helpline: scheme?.helpline
      ? `${isTa ? 'உதவி எண்' : 'Helpline'}: ${scheme.helpline}`
      : isTa
        ? 'உதவி எண்: 1100'
        : 'Helpline: 1100',
    portal: scheme?.officialUrl ?? 'https://www.tnesevai.tn.gov.in/',
    footerTag: isTa ? 'திட்ட தேடல் · சரிபார்த்து விண்ணப்பிக்கவும்' : 'Scheme Finder · Verify before applying',
    category: scheme?.category ?? 'Education',
    level: scheme?.level ?? 'state',
  };
}

const FONT_SANS = 'Plus Jakarta Sans, Noto Sans Tamil, sans-serif';
const FONT_DISPLAY = 'Fraunces, Noto Sans Tamil, Georgia, serif';
const FONT_MONO = 'IBM Plex Mono, monospace';

function renderClassicTemplate(
  copy: PosterCopy,
  width: number,
  height: number,
  pal: PosterPalette,
): string {
  const pad = Math.round(Math.min(width, height) * 0.072);
  const isWide = width > height;
  const isCompact = !isWide && height < 900;

  const colSplitX = isWide ? Math.round(width * 0.56) : pad;
  const leftColW = isWide ? colSplitX - pad - 28 : width - pad * 2;
  const rightColW = isWide ? width - colSplitX - pad : width - pad * 2;
  const titleFontSize = isWide ? (width < 1100 ? 30 : 38) : isCompact ? 31 : 36;
  const bodyFontSize = isWide ? 16 : isCompact ? 15 : 17;
  const titleMaxChars = Math.max(16, Math.floor(leftColW / (titleFontSize * 0.58)));
  const summaryMaxChars = Math.max(24, Math.floor(leftColW / (bodyFontSize * 0.52)));
  const rulesMaxChars = Math.max(22, Math.floor(rightColW / 8.8));
  const titleLines = wrapLines(copy.title, titleMaxChars, 3);
  const summaryLines = wrapLines(copy.summary, summaryMaxChars, isCompact ? 2 : 3);
  const rulesLines = wrapLines(copy.rulesLine, rulesMaxChars, 2);
  const benefitFontSize = isWide && width < 1100 ? 17 : isCompact ? 18 : 21;
  const benefitMaxChars = Math.max(20, Math.floor((leftColW - 40) / (benefitFontSize * 0.54)));

  const headerH = isWide ? Math.round(height * 0.21) : isCompact ? Math.round(height * 0.13) : Math.round(height * 0.14);
  const titleLineStep = titleFontSize + 8;
  const titleStartY = headerH + (isCompact ? 42 : pad + 24);
  const summaryStartY = titleStartY + titleLines.length * titleLineStep + 14;
  const benefitY = summaryStartY + summaryLines.length * 24 + (isCompact ? 16 : 24);
  const benefitH = isCompact ? 62 : 74;
  const checklistY = isWide ? headerH + pad + 10 : benefitY + benefitH + (isCompact ? 22 : 36);
  const rulesEndOffset = 44 + (rulesLines.length - 1) * 22;
  const docStep = isCompact ? 33 : 40;
  const visibleDocs = copy.docs.slice(0, isCompact ? 4 : isWide ? 4 : 5);
  const footerLineY = height - (isCompact ? 106 : pad + 72);

  const emblemSize = isWide ? 74 : isCompact ? 108 : 136;
  const emblemX = isWide ? width - pad - emblemSize : width - pad - emblemSize - 4;
  const emblemY = isWide ? Math.round(pad / 2 + (headerH - pad / 2 - emblemSize) / 2) : checklistY + 38;
  const emblemScale = (emblemSize / 120).toFixed(3);
  const emblemInner = getCategoryEmblemSvg(copy.category, {
    primary: isWide ? pal.tint : pal.primary,
    secondary: pal.accent,
    soft: isWide ? pal.secondary : pal.border,
    paper: '#FFFFFF',
  });
  const crestInner = getOriginCrestSvg(copy.level, pal.tint);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <g id="Background" data-layer-name="Background">
    <rect x="0" y="0" width="${width}" height="${height}" fill="#F8FAFC" />
    <rect x="${pad / 2}" y="${pad / 2}" width="${width - pad}" height="${height - pad}" rx="12" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2" />
  </g>

  <g id="Geometric_Accents" data-layer-name="Geometric Accents">
    <rect x="${pad / 2}" y="${pad / 2}" width="${width - pad}" height="${headerH - pad / 2}" rx="10" fill="${pal.primary}" />
    <rect x="${pad / 2}" y="${headerH - 18}" width="${width - pad}" height="18" fill="${pal.primary}" />
    <rect x="${pad / 2}" y="${headerH - 4}" width="${width - pad}" height="4" fill="${pal.accent}" />
    <line x1="${pad}" y1="${footerLineY}" x2="${width - pad}" y2="${footerLineY}" stroke="${pal.border}" stroke-width="2" />
    <polygon points="${width / 2},${footerLineY - 5} ${width / 2 + 5},${footerLineY} ${width / 2},${footerLineY + 5} ${width / 2 - 5},${footerLineY}" fill="${pal.primary}" />
  </g>

  <g id="Category_Illustration" data-layer-name="Category Illustration">
    ${!isWide ? `<g transform="translate(${width - pad - 54}, ${Math.round(pad / 2 + (headerH - pad / 2 - 44) / 2)}) scale(0.68)" opacity="0.5">${crestInner}</g>` : ''}
    <g transform="translate(${emblemX}, ${emblemY}) scale(${emblemScale})">${emblemInner}</g>
  </g>

  <g id="Header_Banner" data-layer-name="Header Banner">
    <text x="${pad}" y="${Math.round(pad / 2 + (headerH - pad / 2) * 0.6)}" fill="${pal.tint}" font-family="${FONT_SANS}" font-size="${isWide ? 20 : 18}" font-weight="600">${escapeXml(copy.kicker)}</text>
  </g>

  <g id="Title_and_Summary" data-layer-name="Title &amp; Summary">
    ${titleLines
      .map(
        (line, i) =>
          `<text x="${pad}" y="${titleStartY + i * titleLineStep}" fill="#0F172A" font-family="${FONT_DISPLAY}" font-size="${titleFontSize}" font-weight="700">${escapeXml(line)}</text>`,
      )
      .join('\n    ')}
    ${summaryLines
      .map(
        (line, i) =>
          `<text x="${pad}" y="${summaryStartY + i * 24}" fill="#475569" font-family="${FONT_SANS}" font-size="${bodyFontSize}" font-weight="400">${escapeXml(line)}</text>`,
      )
      .join('\n    ')}
  </g>

  <g id="Benefit_Callout" data-layer-name="Benefit Highlight">
    <rect x="${pad}" y="${benefitY}" width="${leftColW}" height="${benefitH}" rx="8" fill="${pal.tint}" stroke="${pal.border}" stroke-width="1.5" />
    <text x="${pad + 20}" y="${benefitY + (isCompact ? 23 : 27)}" fill="${pal.primary}" font-family="${FONT_SANS}" font-size="13" font-weight="600">${escapeXml(copy.benefitLabel)}</text>
    <text x="${pad + 20}" y="${benefitY + (isCompact ? 48 : 53)}" fill="${pal.ink}" font-family="${FONT_SANS}" font-size="${benefitFontSize}" font-weight="700">${escapeXml(copy.benefit.slice(0, benefitMaxChars))}</text>
  </g>

  <g id="Eligibility_and_Docs" data-layer-name="Eligibility &amp; Checklist">
    <text x="${colSplitX}" y="${checklistY + 20}" fill="#0F172A" font-family="${FONT_SANS}" font-size="${isCompact ? 19 : 21}" font-weight="700">${escapeXml(copy.checklistHeading)}</text>
    ${rulesLines
      .map(
        (line, i) =>
          `<text x="${colSplitX}" y="${checklistY + 46 + i * 22}" fill="#334155" font-family="${FONT_SANS}" font-size="${isCompact ? 14 : 15}" font-weight="500">${escapeXml(line)}</text>`,
      )
      .join('\n    ')}
    ${visibleDocs
      .map(
        (docLabel, i) => `
    <rect x="${colSplitX}" y="${checklistY + rulesEndOffset + 20 + i * docStep}" width="17" height="17" rx="3" fill="${pal.tint}" stroke="${pal.primary}" stroke-width="1.5" />
    <text x="${colSplitX + 28}" y="${checklistY + rulesEndOffset + 34 + i * docStep}" fill="#1E293B" font-family="${FONT_SANS}" font-size="${isCompact ? 15 : 17}" font-weight="500">${escapeXml(docLabel)}</text>`,
      )
      .join('')}
  </g>

  <g id="Footer_Contact" data-layer-name="Footer &amp; Helpline">
    <text x="${pad}" y="${footerLineY + 32}" fill="#0F172A" font-family="${FONT_SANS}" font-size="${isCompact ? 18 : 20}" font-weight="700">${escapeXml(copy.helpline)}</text>
    <text x="${pad}" y="${footerLineY + 55}" fill="${pal.primary}" font-family="${FONT_MONO}" font-size="13" font-weight="500">${escapeXml(copy.portal)}</text>
    <text x="${width - pad}" y="${footerLineY + 45}" text-anchor="end" fill="#64748B" font-family="${FONT_SANS}" font-size="13" font-weight="500">${escapeXml(copy.footerTag)}</text>
  </g>
</svg>`;
}

function renderEditorialSplitTemplate(
  copy: PosterCopy,
  width: number,
  height: number,
  pal: PosterPalette,
): string {
  const isWide = width > height;
  const railW = Math.round(width * (isWide ? 0.34 : 0.33));
  const pad = Math.round(Math.min(width, height) * 0.065);
  const mainX = railW + pad;
  const mainW = width - railW - pad * 2;
  const isCompact = height < 860;

  const titleFontSize = isWide ? (width > 1100 ? 40 : 32) : isCompact ? 29 : 34;
  const titleLines = wrapLines(copy.title, Math.max(14, Math.floor(mainW / (titleFontSize * 0.58))), 3);
  const summaryLines = wrapLines(copy.summary, Math.max(20, Math.floor(mainW / 8.8)), isCompact ? 3 : 4);
  const rulesLines = wrapLines(copy.rulesLine, Math.max(20, Math.floor(mainW / 8.4)), 2);
  const benefitLines = wrapLines(copy.benefit, Math.max(14, Math.floor((railW - 44) / 11)), 3);

  const emblemSize = Math.min(railW - 48, isCompact ? 136 : 168);
  const emblemX = Math.round((railW - emblemSize) / 2);
  const emblemY = Math.round(height * (isCompact ? 0.14 : 0.16));
  const emblemScale = (emblemSize / 120).toFixed(3);

  const emblemInner = getCategoryEmblemSvg(copy.category, {
    primary: pal.primary,
    secondary: pal.accent,
    soft: pal.border,
    paper: '#FFFFFF',
  });
  const crestInner = getOriginCrestSvg(copy.level, pal.border);

  const kickerY = pad + 26;
  const titleY = kickerY + 46;
  const summaryY = titleY + titleLines.length * (titleFontSize + 8) + 18;
  const checklistY = summaryY + summaryLines.length * 24 + (isCompact ? 34 : 52);
  const docStep = isCompact ? 36 : 44;
  const visibleDocs = copy.docs.slice(0, isCompact ? 4 : 5);
  const footerY = height - pad - 48;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <g id="Background" data-layer-name="Background">
    <rect x="0" y="0" width="${width}" height="${height}" fill="#FFFFFF" />
    <rect x="0" y="0" width="${railW}" height="${height}" fill="${pal.primary}" />
  </g>

  <g id="Geometric_Accents" data-layer-name="Geometric Accents">
    <rect x="${railW - 5}" y="0" width="5" height="${height}" fill="${pal.accent}" />
    <circle cx="${railW / 2}" cy="${emblemY + emblemSize / 2}" r="${Math.round(emblemSize * 0.62)}" fill="${pal.tint}" />
    <circle cx="${railW / 2}" cy="${emblemY + emblemSize / 2}" r="${Math.round(emblemSize * 0.72)}" fill="none" stroke="${pal.border}" stroke-width="1.5" stroke-dasharray="4 5" opacity="0.7" />
    <line x1="26" y1="${height - 130}" x2="${railW - 26}" y2="${height - 130}" stroke="${pal.border}" stroke-width="1" opacity="0.45" />
    <line x1="${mainX}" y1="${footerY - 22}" x2="${width - pad}" y2="${footerY - 22}" stroke="#E2E8F0" stroke-width="1.5" />
  </g>

  <g id="Category_Illustration" data-layer-name="Category Illustration">
    <g transform="translate(${emblemX}, ${emblemY}) scale(${emblemScale})">${emblemInner}</g>
    <g transform="translate(${Math.round(railW / 2 - 22)}, ${height - 110}) scale(0.68)" opacity="0.6">${crestInner}</g>
  </g>

  <g id="Benefit_Callout" data-layer-name="Benefit Highlight">
    <text x="${railW / 2}" y="${emblemY + emblemSize + 72}" text-anchor="middle" fill="${pal.border}" font-family="${FONT_SANS}" font-size="13" font-weight="600">${escapeXml(copy.benefitLabel)}</text>
    ${benefitLines
      .map(
        (line, i) =>
          `<text x="${railW / 2}" y="${emblemY + emblemSize + 104 + i * 28}" text-anchor="middle" fill="#FFFFFF" font-family="${FONT_DISPLAY}" font-size="22" font-weight="700">${escapeXml(line)}</text>`,
      )
      .join('\n    ')}
  </g>

  <g id="Header_Banner" data-layer-name="Header Banner">
    <text x="${mainX}" y="${kickerY}" fill="${pal.primary}" font-family="${FONT_SANS}" font-size="15" font-weight="600">${escapeXml(copy.kicker)}</text>
  </g>

  <g id="Title_and_Summary" data-layer-name="Title &amp; Summary">
    ${titleLines
      .map(
        (line, i) =>
          `<text x="${mainX}" y="${titleY + i * (titleFontSize + 8)}" fill="#0F172A" font-family="${FONT_DISPLAY}" font-size="${titleFontSize}" font-weight="700">${escapeXml(line)}</text>`,
      )
      .join('\n    ')}
    ${summaryLines
      .map(
        (line, i) =>
          `<text x="${mainX}" y="${summaryY + i * 24}" fill="#475569" font-family="${FONT_SANS}" font-size="16" font-weight="400">${escapeXml(line)}</text>`,
      )
      .join('\n    ')}
  </g>

  <g id="Eligibility_and_Docs" data-layer-name="Eligibility &amp; Checklist">
    <text x="${mainX}" y="${checklistY}" fill="#0F172A" font-family="${FONT_SANS}" font-size="19" font-weight="700">${escapeXml(copy.checklistHeading)}</text>
    ${rulesLines
      .map(
        (line, i) =>
          `<text x="${mainX}" y="${checklistY + 28 + i * 22}" fill="#334155" font-family="${FONT_SANS}" font-size="14" font-weight="500">${escapeXml(line)}</text>`,
      )
      .join('\n    ')}
    ${visibleDocs
      .map(
        (docLabel, i) => `
    <rect x="${mainX}" y="${checklistY + 46 + (rulesLines.length - 1) * 22 + 12 + i * docStep}" width="16" height="16" rx="2" fill="${pal.tint}" stroke="${pal.primary}" stroke-width="1.5" />
    <text x="${mainX + 28}" y="${checklistY + 46 + (rulesLines.length - 1) * 22 + 25 + i * docStep}" fill="#1E293B" font-family="${FONT_SANS}" font-size="16" font-weight="500">${escapeXml(docLabel)}</text>`,
      )
      .join('')}
  </g>

  <g id="Footer_Contact" data-layer-name="Footer &amp; Helpline">
    <text x="${mainX}" y="${footerY + 8}" fill="#0F172A" font-family="${FONT_SANS}" font-size="18" font-weight="700">${escapeXml(copy.helpline)}</text>
    <text x="${mainX}" y="${footerY + 32}" fill="${pal.primary}" font-family="${FONT_MONO}" font-size="12" font-weight="500">${escapeXml(copy.portal)}</text>
    <text x="${railW / 2}" y="${height - 28}" text-anchor="middle" fill="${pal.border}" font-family="${FONT_SANS}" font-size="12" font-weight="500">${escapeXml(copy.category)}</text>
  </g>
</svg>`;
}

function renderHeritageArchTemplate(
  copy: PosterCopy,
  width: number,
  height: number,
  pal: PosterPalette,
): string {
  const cx = width / 2;
  const pad = Math.round(Math.min(width, height) * 0.068);
  const isWide = width > height;
  const isCompact = !isWide && height < 900;

  const archW = isWide ? 240 : isCompact ? 200 : 230;
  const archH = isWide ? 168 : isCompact ? 150 : 196;
  const archTop = pad + 24;
  const archLeft = cx - archW / 2;
  const archRight = cx + archW / 2;
  const archMid = archTop + Math.round(archH * 0.52);

  const emblemSize = isWide ? 104 : isCompact ? 96 : 120;
  const emblemX = Math.round(cx - emblemSize / 2);
  const emblemY = Math.round(archTop + (archH - emblemSize) / 2 + 12);
  const emblemScale = (emblemSize / 120).toFixed(3);
  const emblemInner = getCategoryEmblemSvg(copy.category, {
    primary: pal.primary,
    secondary: pal.accent,
    soft: pal.border,
    paper: '#FFFFFF',
  });
  const crestInner = getOriginCrestSvg(copy.level, pal.primary);

  const innerW = width - pad * 2 - 48;
  const kickerY = archTop + archH + 34;
  const titleFontSize = isWide ? 34 : isCompact ? 29 : 36;
  const titleLines = wrapLines(copy.title, Math.max(18, Math.floor(innerW / (titleFontSize * 0.58))), 2);
  const titleY = kickerY + 42;
  const bandY = titleY + titleLines.length * (titleFontSize + 6) + (isCompact ? 14 : 24);
  const bandH = isCompact ? 62 : 70;
  const docsY = bandY + bandH + (isCompact ? 34 : 50);
  const visibleDocs = copy.docs.slice(0, 4);
  const footerY = height - pad - 54;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <g id="Background" data-layer-name="Background">
    <rect x="0" y="0" width="${width}" height="${height}" fill="${pal.tint}" />
    <rect x="${pad / 2}" y="${pad / 2}" width="${width - pad}" height="${height - pad}" rx="6" fill="#FFFFFF" stroke="${pal.primary}" stroke-width="2" />
    <rect x="${pad / 2 + 10}" y="${pad / 2 + 10}" width="${width - pad - 20}" height="${height - pad - 20}" rx="3" fill="none" stroke="${pal.border}" stroke-width="1.5" />
  </g>

  <g id="Geometric_Accents" data-layer-name="Geometric Accents">
    <path d="M${archLeft - 10} ${archTop + archH} V${archMid} C${archLeft - 10} ${archTop + 18} ${cx - 46} ${archTop - 4} ${cx} ${archTop - 10} C${cx + 46} ${archTop - 4} ${archRight + 10} ${archTop + 18} ${archRight + 10} ${archMid} V${archTop + archH}" fill="none" stroke="${pal.border}" stroke-width="2" />
    <path d="M${archLeft} ${archTop + archH} V${archMid} C${archLeft} ${archTop + 26} ${cx - 40} ${archTop + 6} ${cx} ${archTop} C${cx + 40} ${archTop + 6} ${archRight} ${archTop + 26} ${archRight} ${archMid} V${archTop + archH} Z" fill="${pal.primary}" />
    <circle cx="${cx}" cy="${emblemY + emblemSize / 2}" r="${Math.round(emblemSize * 0.54)}" fill="${pal.tint}" />
    <line x1="${pad + 36}" y1="${archTop + archH}" x2="${width - pad - 36}" y2="${archTop + archH}" stroke="${pal.border}" stroke-width="1.5" />
    <line x1="${pad + 36}" y1="${footerY - 18}" x2="${width - pad - 36}" y2="${footerY - 18}" stroke="${pal.border}" stroke-width="1.5" />
    <polygon points="${cx},${footerY - 24} ${cx + 6},${footerY - 18} ${cx},${footerY - 12} ${cx - 6},${footerY - 18}" fill="${pal.primary}" />
  </g>

  <g id="Category_Illustration" data-layer-name="Category Illustration">
    <g transform="translate(${emblemX}, ${emblemY}) scale(${emblemScale})">${emblemInner}</g>
    <g transform="translate(${pad + 34}, ${archTop + 22}) scale(0.75)" opacity="0.28">${crestInner}</g>
    <g transform="translate(${width - pad - 82}, ${archTop + 22}) scale(0.75)" opacity="0.28">${crestInner}</g>
  </g>

  <g id="Header_Banner" data-layer-name="Header Banner">
    <text x="${cx}" y="${kickerY}" text-anchor="middle" fill="${pal.primary}" font-family="${FONT_SANS}" font-size="15" font-weight="600">${escapeXml(copy.kicker)}</text>
  </g>

  <g id="Title_and_Summary" data-layer-name="Title &amp; Summary">
    ${titleLines
      .map(
        (line, i) =>
          `<text x="${cx}" y="${titleY + i * (titleFontSize + 6)}" text-anchor="middle" fill="#0F172A" font-family="${FONT_DISPLAY}" font-size="${titleFontSize}" font-weight="700">${escapeXml(line)}</text>`,
      )
      .join('\n    ')}
  </g>

  <g id="Benefit_Callout" data-layer-name="Benefit Highlight">
    <rect x="${pad + 24}" y="${bandY}" width="${innerW}" height="${bandH}" rx="4" fill="${pal.primary}" />
    <text x="${cx}" y="${bandY + 23}" text-anchor="middle" fill="${pal.border}" font-family="${FONT_SANS}" font-size="13" font-weight="600">${escapeXml(copy.benefitLabel)}</text>
    <text x="${cx}" y="${bandY + (isCompact ? 47 : 51)}" text-anchor="middle" fill="#FFFFFF" font-family="${FONT_SANS}" font-size="${isCompact ? 19 : 22}" font-weight="700">${escapeXml(copy.benefit.slice(0, 52))}</text>
  </g>

  <g id="Eligibility_and_Docs" data-layer-name="Eligibility &amp; Checklist">
    <text x="${cx}" y="${docsY}" text-anchor="middle" fill="#0F172A" font-family="${FONT_SANS}" font-size="17" font-weight="700">${escapeXml(copy.rulesLine.slice(0, 68))}</text>
    <text x="${cx}" y="${docsY + 30}" text-anchor="middle" fill="${pal.primary}" font-family="${FONT_SANS}" font-size="14" font-weight="600">${escapeXml(copy.checklistHeading)}</text>
    ${visibleDocs
      .map((docLabel, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const colW = Math.round(innerW / 2) - 16;
        const x = pad + 32 + col * (colW + 24);
        const y = docsY + 52 + row * 40;
        return `
    <rect x="${x}" y="${y}" width="16" height="16" rx="2" fill="${pal.tint}" stroke="${pal.primary}" stroke-width="1.5" />
    <text x="${x + 26}" y="${y + 13}" fill="#1E293B" font-family="${FONT_SANS}" font-size="15" font-weight="500">${escapeXml(docLabel)}</text>`;
      })
      .join('')}
  </g>

  <g id="Footer_Contact" data-layer-name="Footer &amp; Helpline">
    <text x="${cx}" y="${footerY + 12}" text-anchor="middle" fill="#0F172A" font-family="${FONT_SANS}" font-size="18" font-weight="700">${escapeXml(copy.helpline)}</text>
    <text x="${cx}" y="${footerY + 34}" text-anchor="middle" fill="${pal.primary}" font-family="${FONT_MONO}" font-size="12" font-weight="500">${escapeXml(copy.portal)}</text>
  </g>
</svg>`;
}

function renderBoldFlyerTemplate(
  copy: PosterCopy,
  width: number,
  height: number,
  pal: PosterPalette,
): string {
  const pad = Math.round(Math.min(width, height) * 0.068);
  const isWide = width > height;
  const isCompact = !isWide && height < 900;
  const innerW = width - pad * 2;

  const emblemBox = isWide ? 104 : isCompact ? 96 : 112;
  const headTextW = innerW - emblemBox - 28;
  const titleFontSize = isWide ? (width > 1100 ? 40 : 32) : isCompact ? 32 : 38;
  const titleLines = wrapLines(copy.title, Math.max(15, Math.floor(headTextW / (titleFontSize * 0.56))), 3);
  const kickerY = pad + 18;
  const titleY = kickerY + 40;

  const heroY = Math.max(pad + emblemBox + 28, titleY + titleLines.length * (titleFontSize + 6) + 20);
  const heroH = isWide ? 132 : isCompact ? 138 : 172;
  const benefitLines = wrapLines(copy.benefit, Math.max(18, Math.floor((innerW - 72) / 17)), 2);

  const lowerY = heroY + heroH + (isCompact ? 34 : 46);
  const footerH = isCompact ? 86 : 98;
  const footerY = height - footerH;
  const visibleDocs = copy.docs.slice(0, isCompact ? 4 : isWide ? 4 : 5);
  const summaryLines = wrapLines(copy.summary, Math.max(22, Math.floor((innerW * 0.46) / 8.5)), 4);

  const emblemInner = getCategoryEmblemSvg(copy.category, {
    primary: pal.primary,
    secondary: pal.accent,
    soft: pal.border,
    paper: '#FFFFFF',
  });
  const emblemScale = ((emblemBox - 16) / 120).toFixed(3);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <g id="Background" data-layer-name="Background">
    <rect x="0" y="0" width="${width}" height="${height}" fill="#FFFFFF" />
    <rect x="0" y="0" width="${width}" height="10" fill="${pal.primary}" />
  </g>

  <g id="Geometric_Accents" data-layer-name="Geometric Accents">
    <rect x="${width - pad - emblemBox}" y="${pad}" width="${emblemBox}" height="${emblemBox}" rx="12" fill="${pal.tint}" stroke="${pal.border}" stroke-width="2" />
    <rect x="${pad}" y="${heroY}" width="${innerW}" height="${heroH}" rx="12" fill="${pal.primary}" />
    <circle cx="${width - pad - 56}" cy="${heroY + heroH / 2}" r="${Math.round(heroH * 0.52)}" fill="${pal.secondary}" />
    <circle cx="${width - pad - 24}" cy="${heroY + heroH / 2}" r="${Math.round(heroH * 0.28)}" fill="${pal.accent}" opacity="0.4" />
    <rect x="0" y="${footerY}" width="${width}" height="${footerH}" fill="${pal.ink}" />
  </g>

  <g id="Category_Illustration" data-layer-name="Category Illustration">
    <g transform="translate(${width - pad - emblemBox + 8}, ${pad + 8}) scale(${emblemScale})">${emblemInner}</g>
  </g>

  <g id="Header_Banner" data-layer-name="Header Banner">
    <text x="${pad}" y="${kickerY}" fill="${pal.primary}" font-family="${FONT_SANS}" font-size="15" font-weight="700">${escapeXml(copy.kicker)}</text>
  </g>

  <g id="Title_and_Summary" data-layer-name="Title &amp; Summary">
    ${titleLines
      .map(
        (line, i) =>
          `<text x="${pad}" y="${titleY + i * (titleFontSize + 6)}" fill="#0F172A" font-family="${FONT_DISPLAY}" font-size="${titleFontSize}" font-weight="700">${escapeXml(line)}</text>`,
      )
      .join('\n    ')}
  </g>

  <g id="Benefit_Callout" data-layer-name="Benefit Highlight">
    <text x="${pad + 28}" y="${heroY + 38}" fill="${pal.border}" font-family="${FONT_SANS}" font-size="14" font-weight="600">${escapeXml(copy.benefitLabel)}</text>
    ${benefitLines
      .map(
        (line, i) =>
          `<text x="${pad + 28}" y="${heroY + 78 + i * 38}" fill="#FFFFFF" font-family="${FONT_SANS}" font-size="${isCompact ? 26 : 30}" font-weight="700">${escapeXml(line)}</text>`,
      )
      .join('\n    ')}
  </g>

  <g id="Eligibility_and_Docs" data-layer-name="Eligibility &amp; Checklist">
    ${
      isWide
        ? `
    <text x="${pad}" y="${lowerY}" fill="#0F172A" font-family="${FONT_SANS}" font-size="18" font-weight="700">${escapeXml(copy.rulesLine.slice(0, 52))}</text>
    ${summaryLines
      .map(
        (line, i) =>
          `<text x="${pad}" y="${lowerY + 32 + i * 24}" fill="#475569" font-family="${FONT_SANS}" font-size="15">${escapeXml(line)}</text>`,
      )
      .join('\n    ')}
    <text x="${pad + Math.round(innerW * 0.54)}" y="${lowerY}" fill="${pal.primary}" font-family="${FONT_SANS}" font-size="18" font-weight="700">${escapeXml(copy.checklistHeading)}</text>
    ${visibleDocs
      .map(
        (docLabel, i) => `
    <rect x="${pad + Math.round(innerW * 0.54)}" y="${lowerY + 20 + i * 34}" width="16" height="16" rx="2" fill="${pal.tint}" stroke="${pal.primary}" stroke-width="1.5" />
    <text x="${pad + Math.round(innerW * 0.54) + 26}" y="${lowerY + 33 + i * 34}" fill="#1E293B" font-family="${FONT_SANS}" font-size="16" font-weight="500">${escapeXml(docLabel)}</text>`,
      )
      .join('')}`
        : `
    <text x="${pad}" y="${lowerY}" fill="#0F172A" font-family="${FONT_SANS}" font-size="19" font-weight="700">${escapeXml(copy.checklistHeading)}</text>
    <text x="${pad}" y="${lowerY + 28}" fill="#334155" font-family="${FONT_SANS}" font-size="15" font-weight="500">${escapeXml(copy.rulesLine.slice(0, 62))}</text>
    ${visibleDocs
      .map((docLabel, i) => {
        const y = lowerY + 54 + i * (isCompact ? 34 : 42);
        return `
    <rect x="${pad}" y="${y}" width="18" height="18" rx="3" fill="${pal.tint}" stroke="${pal.primary}" stroke-width="1.5" />
    <text x="${pad + 30}" y="${y + 14}" fill="#1E293B" font-family="${FONT_SANS}" font-size="${isCompact ? 16 : 18}" font-weight="500">${escapeXml(docLabel)}</text>`;
      })
      .join('')}`
    }
  </g>

  <g id="Footer_Contact" data-layer-name="Footer &amp; Helpline">
    <text x="${pad}" y="${footerY + 38}" fill="#FFFFFF" font-family="${FONT_SANS}" font-size="20" font-weight="700">${escapeXml(copy.helpline)}</text>
    <text x="${pad}" y="${footerY + 64}" fill="${pal.border}" font-family="${FONT_MONO}" font-size="13" font-weight="500">${escapeXml(copy.portal)}</text>
    <text x="${width - pad}" y="${footerY + 52}" text-anchor="end" fill="${pal.border}" font-family="${FONT_SANS}" font-size="13" font-weight="500">${escapeXml(copy.footerTag)}</text>
  </g>
</svg>`;
}

/**
 * Deterministic, cleanly layered civic awareness poster templates.
 * Distinct from Nano Banana 3 AI generation — offers 4 editable designs
 * with semantic <g> layers, category vector illustration, and 6 civic palettes.
 */
export function buildStarterTemplateSvg(
  scheme: Scheme | null,
  ratio: AspectRatio,
  lang: Language,
  templateId: PosterTemplateId = 'classic',
  paletteIndex = 0,
): string {
  const { width, height } = getDimensionsForRatio(ratio);
  const copy = extractCopy(scheme, lang);
  const pal = POSTER_PALETTES[paletteIndex] ?? POSTER_PALETTES[0];

  switch (templateId) {
    case 'editorial_split':
      return renderEditorialSplitTemplate(copy, width, height, pal);
    case 'heritage_arch':
      return renderHeritageArchTemplate(copy, width, height, pal);
    case 'bold_flyer':
      return renderBoldFlyerTemplate(copy, width, height, pal);
    case 'classic':
    default:
      return renderClassicTemplate(copy, width, height, pal);
  }
}

export function normalizeHex(color: string | null): string | null {
  if (!color) return null;
  const trimmed = color.trim();
  if (!trimmed || trimmed === 'none' || trimmed === 'transparent' || trimmed.startsWith('url(')) {
    return null;
  }
  const shortHex = /^#([0-9a-fA-F]{3})$/.exec(trimmed);
  if (shortHex) {
    const [r, g, b] = shortHex[1].split('');
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  const fullHex = /^#([0-9a-fA-F]{6})$/.exec(trimmed);
  if (fullHex) return `#${fullHex[1]}`.toUpperCase();

  const rgbMatch = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(trimmed);
  if (rgbMatch) {
    const toHex = (n: string) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0');
    return `#${toHex(rgbMatch[1])}${toHex(rgbMatch[2])}${toHex(rgbMatch[3])}`.toUpperCase();
  }
  return null;
}

export function serializeSvgElement(svgEl: SVGSVGElement, stripInternal = false): string {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  if (!clone.getAttribute('xmlns')) {
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  }
  clone.querySelectorAll('[data-sf-selected]').forEach((el) => el.removeAttribute('data-sf-selected'));
  if (stripInternal) {
    clone.querySelectorAll('[data-sf-layer]').forEach((el) => el.removeAttribute('data-sf-layer'));
    clone.querySelectorAll('[data-sf-text]').forEach((el) => el.removeAttribute('data-sf-text'));
  }
  return new XMLSerializer().serializeToString(clone);
}
