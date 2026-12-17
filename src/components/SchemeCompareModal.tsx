import { useEffect } from 'react';
import { Check, ExternalLink, X } from 'lucide-react';
import type { DocumentId, EligibilityEvaluation, Language, Scheme } from '../types';
import {
  CATEGORY_LABELS,
  DOCUMENT_LABELS,
  GENDER_LABELS,
  OCCUPATION_LABELS,
  pick,
  UI_COPY,
} from '../i18n/translations';
import { formatInr, isSafeHttpsUrl } from '../lib/validation';
import { SchemeArtwork } from './SchemeArtwork';

interface Props {
  open: boolean;
  schemes: Scheme[];
  evaluations: EligibilityEvaluation[] | null;
  ownedDocs: Set<DocumentId>;
  lang: Language;
  onRemove: (slug: string) => void;
  onSelectDetails: (slug: string) => void;
  onClose: () => void;
}

export function SchemeCompareModal({
  open,
  schemes,
  evaluations,
  ownedDocs,
  lang,
  onRemove,
  onSelectDetails,
  onClose,
}: Props) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose, open]);

  if (!open || schemes.length === 0) return null;

  const isTa = lang === 'ta';
  const getEval = (slug: string) => evaluations?.find((e) => e.scheme.slug === slug) ?? null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={isTa ? 'திட்டங்களை ஒப்பிடு' : 'Compare schemes'}
    >
      <button
        type="button"
        aria-label={pick(UI_COPY.close, lang)}
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/55 backdrop-blur-[1px]"
      />
      <div className="relative z-10 w-full max-w-5xl max-h-[88vh] overflow-hidden rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              {isTa ? 'திட்டங்களை அருகருகே ஒப்பிடு' : 'Compare schemes side by side'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
              {schemes.length} / 3 {isTa ? 'தேர்ந்தெடுக்கப்பட்டது' : 'selected'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={pick(UI_COPY.close, lang)}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-auto flex-1">
          <table className="w-full min-w-[680px] text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
                <th className="p-4 w-44 text-xs font-semibold text-slate-500 dark:text-slate-400 align-bottom">
                  {isTa ? 'விவரம்' : 'Criteria'}
                </th>
                {schemes.map((s) => (
                  <th key={s.slug} className="p-4 align-top border-l border-slate-200 dark:border-slate-800">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-3 min-w-0">
                        <SchemeArtwork
                          category={s.category}
                          level={s.level}
                          variant="thumb"
                          className="w-11 h-11 rounded-lg"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-normal text-slate-500 dark:text-slate-400">
                            {s.level === 'state' ? pick(UI_COPY.tamilNadu, lang) : pick(UI_COPY.central, lang)}
                            {' · '}
                            {pick(CATEGORY_LABELS[s.category], lang)}
                          </p>
                          <p className="font-display text-base font-semibold text-slate-900 dark:text-white leading-snug mt-0.5">
                            {isTa ? s.nameTa : s.nameEn}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemove(s.slug)}
                        aria-label={`Remove ${s.nameEn}`}
                        className="p-1 rounded text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs sm:text-sm">
              {evaluations && (
                <tr>
                  <th className="p-4 text-xs font-medium text-slate-500 dark:text-slate-400 align-top">
                    {isTa ? 'உங்கள் தகுதி' : 'Your status'}
                  </th>
                  {schemes.map((s) => {
                    const ev = getEval(s.slug);
                    return (
                      <td key={s.slug} className="p-4 border-l border-slate-200 dark:border-slate-800 align-top">
                        {ev?.eligible ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                            <Check className="w-4 h-4" />
                            {pick(UI_COPY.statEligible, lang)}
                          </span>
                        ) : ev ? (
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1 font-semibold text-rose-700 dark:text-rose-400">
                              <X className="w-4 h-4" />
                              {pick(UI_COPY.statNotEligible, lang)}
                            </span>
                            <p className="text-xs text-slate-600 dark:text-slate-400">
                              {isTa ? ev.reasons[0]?.ta : ev.reasons[0]?.en}
                            </p>
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
                    );
                  })}
                </tr>
              )}
              <tr>
                <th className="p-4 text-xs font-medium text-slate-500 dark:text-slate-400 align-top">
                  {isTa ? 'முக்கிய நன்மை' : 'Key benefit'}
                </th>
                {schemes.map((s) => (
                  <td
                    key={s.slug}
                    className="p-4 border-l border-slate-200 dark:border-slate-800 font-semibold text-teal-800 dark:text-teal-300 tabular-nums align-top"
                  >
                    {isTa ? s.benefitTa : s.benefitEn}
                  </td>
                ))}
              </tr>
              <tr>
                <th className="p-4 text-xs font-medium text-slate-500 dark:text-slate-400 align-top">
                  {pick(UI_COPY.department, lang)}
                </th>
                {schemes.map((s) => (
                  <td key={s.slug} className="p-4 border-l border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 align-top">
                    {isTa ? s.departmentTa : s.departmentEn}
                  </td>
                ))}
              </tr>
              <tr>
                <th className="p-4 text-xs font-medium text-slate-500 dark:text-slate-400 align-top">
                  {pick(UI_COPY.ageRange, lang)}
                </th>
                {schemes.map((s) => (
                  <td key={s.slug} className="p-4 border-l border-slate-200 dark:border-slate-800 tabular-nums text-slate-900 dark:text-slate-100 align-top">
                    {s.minAge}–{s.maxAge} {pick(UI_COPY.years, lang)}
                  </td>
                ))}
              </tr>
              <tr>
                <th className="p-4 text-xs font-medium text-slate-500 dark:text-slate-400 align-top">
                  {pick(UI_COPY.maxIncome, lang)}
                </th>
                {schemes.map((s) => (
                  <td key={s.slug} className="p-4 border-l border-slate-200 dark:border-slate-800 tabular-nums text-slate-900 dark:text-slate-100 align-top">
                    {formatInr(s.maxIncome)}
                  </td>
                ))}
              </tr>
              <tr>
                <th className="p-4 text-xs font-medium text-slate-500 dark:text-slate-400 align-top">
                  {pick(UI_COPY.residency, lang)}
                </th>
                {schemes.map((s) => (
                  <td key={s.slug} className="p-4 border-l border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 align-top">
                    {s.stateRequirement === 'Tamil Nadu' ? pick(UI_COPY.stateTn, lang) : pick(UI_COPY.anyState, lang)}
                  </td>
                ))}
              </tr>
              <tr>
                <th className="p-4 text-xs font-medium text-slate-500 dark:text-slate-400 align-top">
                  {pick(UI_COPY.gender, lang)} / {pick(UI_COPY.category, lang)}
                </th>
                {schemes.map((s) => (
                  <td key={s.slug} className="p-4 border-l border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 align-top">
                    {s.genders.length === 0 ? pick(UI_COPY.allGroups, lang) : s.genders.map((g) => pick(GENDER_LABELS[g], lang)).join(', ')}
                    {' · '}
                    {s.communities.length === 0 ? pick(UI_COPY.allGroups, lang) : s.communities.join(', ')}
                  </td>
                ))}
              </tr>
              <tr>
                <th className="p-4 text-xs font-medium text-slate-500 dark:text-slate-400 align-top">
                  {pick(UI_COPY.occupation, lang)}
                </th>
                {schemes.map((s) => (
                  <td key={s.slug} className="p-4 border-l border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 align-top">
                    {s.occupations.length === 0 ? pick(UI_COPY.allGroups, lang) : s.occupations.map((o) => pick(OCCUPATION_LABELS[o], lang)).join(', ')}
                  </td>
                ))}
              </tr>
              <tr>
                <th className="p-4 text-xs font-medium text-slate-500 dark:text-slate-400 align-top">
                  {pick(UI_COPY.docChecklist, lang)}
                </th>
                {schemes.map((s) => (
                  <td key={s.slug} className="p-4 border-l border-slate-200 dark:border-slate-800 align-top">
                    <ul className="space-y-1 text-xs">
                      {s.requiredDocs.map((docId) => {
                        const has = ownedDocs.has(docId);
                        return (
                          <li key={docId} className="flex items-center justify-between gap-2">
                            <span className="text-slate-700 dark:text-slate-300">
                              {pick(DOCUMENT_LABELS[docId], lang)}
                            </span>
                            <span
                              className={`font-medium shrink-0 ${
                                has
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-amber-700 dark:text-amber-400'
                              }`}
                            >
                              {has ? pick(UI_COPY.have, lang) : pick(UI_COPY.missing, lang)}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </td>
                ))}
              </tr>
              <tr>
                <th className="p-4 text-xs font-medium text-slate-500 dark:text-slate-400 align-top">
                  {pick(UI_COPY.helpline, lang)}
                </th>
                {schemes.map((s) => (
                  <td key={s.slug} className="p-4 border-l border-slate-200 dark:border-slate-800 font-mono text-xs text-slate-900 dark:text-slate-100 align-top">
                    {s.helpline || '1100'}
                  </td>
                ))}
              </tr>
              <tr>
                <th className="p-4 text-xs font-medium text-slate-500 dark:text-slate-400" />
                {schemes.map((s) => {
                  const safeUrl = isSafeHttpsUrl(s.officialUrl) ? s.officialUrl : null;
                  return (
                    <td key={s.slug} className="p-4 border-l border-slate-200 dark:border-slate-800">
                      <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectDetails(s.slug);
                          }}
                          className="text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap"
                        >
                          {pick(UI_COPY.viewDetails, lang)}
                        </button>
                        {safeUrl && (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white whitespace-nowrap"
                          >
                            <span>{pick(UI_COPY.officialPortal, lang)}</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
