import type {
  CitizenProfileInput,
  DocumentId,
  EligibilityEvaluation,
  Language,
  Scheme,
} from '../types';
import { ALL_DOCUMENTS, formatInr } from './validation';
import {
  DOCUMENT_LABELS,
  GENDER_LABELS,
  OCCUPATION_LABELS,
  pick,
  UI_COPY,
} from '../i18n/translations';
import type { FamilyMember } from '../data/toolkitData';

export const OWNED_DOCS_KEY = 'sf_owned_docs';
export const FAMILY_KEY = 'sf_family_members';

export function readLocalOwnedDocs(fallback: DocumentId[] = ['aadhaar']): DocumentId[] {
  try {
    const raw = localStorage.getItem(OWNED_DOCS_KEY);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return fallback;
    const valid = parsed.filter(
      (item): item is DocumentId =>
        typeof item === 'string' && (ALL_DOCUMENTS as string[]).includes(item),
    );
    return Array.from(new Set(valid));
  } catch {
    return fallback;
  }
}

export function writeLocalOwnedDocs(docs: DocumentId[]): void {
  try {
    localStorage.setItem(OWNED_DOCS_KEY, JSON.stringify(Array.from(new Set(docs))));
  } catch {
    // Ignore storage quota or private-mode failures
  }
}

export function readLocalFamily(): FamilyMember[] {
  try {
    const raw = localStorage.getItem(FAMILY_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((m): m is FamilyMember => {
        if (typeof m !== 'object' || m === null) return false;
        const rec = m as Record<string, unknown>;
        return (
          typeof rec.id === 'string' &&
          typeof rec.name === 'string' &&
          typeof rec.relation === 'string' &&
          typeof rec.profile === 'object' &&
          rec.profile !== null
        );
      })
      .slice(0, 6);
  } catch {
    return [];
  }
}

export function writeLocalFamily(members: FamilyMember[]): void {
  try {
    localStorage.setItem(FAMILY_KEY, JSON.stringify(members.slice(0, 6)));
  } catch {
    // Ignore storage quota failures
  }
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.className = 'fixed -left-[9999px] top-0 opacity-0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

export function formatSchemeShareText(scheme: Scheme, lang: Language): string {
  const isTa = lang === 'ta';
  const name = isTa ? scheme.nameTa : scheme.nameEn;
  const benefit = isTa ? scheme.benefitTa : scheme.benefitEn;
  const summary = isTa ? scheme.summaryTa : scheme.summaryEn;
  const docs = scheme.requiredDocs.map((d) => pick(DOCUMENT_LABELS[d], lang)).join(', ');
  const lines = [
    name,
    `${isTa ? 'நன்மை' : 'Benefit'}: ${benefit}`,
    summary,
    `${pick(UI_COPY.ageRange, lang)}: ${scheme.minAge}–${scheme.maxAge} · ${pick(UI_COPY.maxIncome, lang)}: ${formatInr(scheme.maxIncome)}`,
    `${isTa ? 'தேவையான ஆவணங்கள்' : 'Required documents'}: ${docs}`,
  ];
  if (scheme.helpline) {
    lines.push(`${pick(UI_COPY.helpline, lang)}: ${scheme.helpline}`);
  }
  if (scheme.officialUrl) {
    lines.push(`${pick(UI_COPY.officialPortal, lang)}: ${scheme.officialUrl}`);
  }
  return lines.join('\n');
}

export function formatEligibilityReport(
  profile: CitizenProfileInput,
  evaluations: EligibilityEvaluation[],
  lang: Language,
): string {
  const isTa = lang === 'ta';
  const eligible = evaluations.filter((e) => e.eligible);
  const nearMiss = evaluations.filter((e) => !e.eligible && e.reasons.length === 1);
  const lines: string[] = [
    isTa ? 'திட்ட தேடல் — தகுதிச் சுருக்கம்' : 'Scheme Finder — Eligibility Summary',
    `${profile.age} ${pick(UI_COPY.years, lang)} · ${formatInr(profile.income)} · ${pick(GENDER_LABELS[profile.gender], lang)} · ${pick(OCCUPATION_LABELS[profile.occupation], lang)} · ${profile.category} · ${profile.state === 'Tamil Nadu' ? pick(UI_COPY.stateTn, lang) : pick(UI_COPY.stateOther, lang)}`,
    '',
    isTa
      ? `தகுதியுள்ள திட்டங்கள் (${eligible.length}):`
      : `Eligible schemes (${eligible.length}):`,
  ];

  if (eligible.length === 0) {
    lines.push(isTa ? '• பொருந்தும் திட்டங்கள் இல்லை.' : '• No direct matches found.');
  } else {
    for (const ev of eligible) {
      const missing = ev.missingDocs.map((d) => pick(DOCUMENT_LABELS[d], lang)).join(', ');
      lines.push(
        `• ${isTa ? ev.scheme.nameTa : ev.scheme.nameEn} — ${isTa ? ev.scheme.benefitTa : ev.scheme.benefitEn}`,
      );
      lines.push(
        missing
          ? `  ${isTa ? 'இல்லாத ஆவணங்கள்' : 'Missing docs'}: ${missing}`
          : `  ${isTa ? 'அனைத்து ஆவணங்களும் தயார்' : 'All required documents ready'}`,
      );
    }
  }

  if (nearMiss.length > 0) {
    lines.push('');
    lines.push(
      isTa
        ? `1 விதி மட்டும் குறைவு (${nearMiss.length}):`
        : `Almost eligible — 1 rule away (${nearMiss.length}):`,
    );
    for (const ev of nearMiss.slice(0, 5)) {
      const reason = isTa ? ev.reasons[0].ta : ev.reasons[0].en;
      lines.push(`• ${isTa ? ev.scheme.nameTa : ev.scheme.nameEn} (${reason})`);
    }
  }

  return lines.join('\n');
}
