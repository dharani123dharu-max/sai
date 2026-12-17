import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  GitCompareArrows,
  Layers,
  Square,
  Volume2,
  X,
} from 'lucide-react';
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
import { CATEGORY_THEMES } from '../lib/categoryArt';
import { copyTextToClipboard, formatSchemeShareText } from '../lib/localPrefs';
import { ReadinessBar, SchemeArtwork } from './SchemeArtwork';

interface Props {
  scheme: Scheme | null;
  evaluation: EligibilityEvaluation | null;
  ownedDocs: Set<DocumentId>;
  onToggleDoc?: (docId: DocumentId) => void;
  isBookmarked: boolean;
  onToggleBookmark: (scheme: Scheme) => void;
  isCompared?: boolean;
  onToggleCompare?: (slug: string) => void;
  onClose: () => void;
  lang: Language;
}

export function SchemeDetailDrawer({
  scheme,
  evaluation,
  ownedDocs,
  onToggleDoc,
  isBookmarked,
  onToggleBookmark,
  isCompared = false,
  onToggleCompare,
  onClose,
  lang,
}: Props) {
  const [speaking, setSpeaking] = useState(false);
  const [copied, setCopied] = useState(false);
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    if (!scheme) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose, scheme]);

  useEffect(() => {
    setCopied(false);
    setSpeaking(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [lang, scheme]);

  if (!scheme) return null;

  const title = lang === 'ta' ? scheme.nameTa : scheme.nameEn;
  const altTitle = lang === 'ta' ? scheme.nameEn : scheme.nameTa;
  const summary = lang === 'ta' ? scheme.summaryTa : scheme.summaryEn;
  const benefit = lang === 'ta' ? scheme.benefitTa : scheme.benefitEn;
  const department = lang === 'ta' ? scheme.departmentTa : scheme.departmentEn;
  const steps = lang === 'ta' ? scheme.stepsTa : scheme.stepsEn;
  const levelLabel = scheme.level === 'state' ? pick(UI_COPY.tamilNadu, lang) : pick(UI_COPY.central, lang);
  const catLabel = pick(CATEGORY_LABELS[scheme.category], lang);
  const catTheme = CATEGORY_THEMES[scheme.category];
  const safeUrl = isSafeHttpsUrl(scheme.officialUrl) ? scheme.officialUrl : null;
  const readyCount = scheme.requiredDocs.filter((d) => ownedDocs.has(d)).length;

  function handleToggleSpeech() {
    if (!canSpeak || !scheme) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const parts = [
      title,
      `${lang === 'ta' ? 'முக்கிய நன்மை' : 'Key benefit'}: ${benefit}.`,
      summary,
      `${pick(UI_COPY.ageRange, lang)}: ${scheme.minAge} ${lang === 'ta' ? 'முதல்' : 'to'} ${scheme.maxAge}. ${pick(UI_COPY.maxIncome, lang)}: ${formatInr(scheme.maxIncome)}.`,
      steps.length > 0 ? `${pick(UI_COPY.howToApply, lang)}: ${steps.join(' ')}` : '',
    ].filter(Boolean);
    const utterance = new SpeechSynthesisUtterance(parts.join(' '));
    utterance.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  async function handleCopyDetails() {
    if (!scheme) return;
    const ok = await copyTextToClipboard(formatSchemeShareText(scheme, lang));
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end print:hidden" role="dialog" aria-modal="true" aria-label={title}>
      <button
        type="button"
        aria-label={pick(UI_COPY.close, lang)}
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-[1px]"
      />
      <aside className="relative z-10 w-full max-w-xl h-full overflow-y-auto bg-white dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800 flex flex-col">
        <div className="sticky top-0 z-10 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              <span>{levelLabel}</span>
              <span aria-hidden="true"> · </span>
              <span>{catLabel}</span>
              {evaluation && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span
                    className={
                      evaluation.eligible
                        ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                        : 'font-semibold text-rose-700 dark:text-rose-400'
                    }
                  >
                    {evaluation.eligible
                      ? pick(UI_COPY.statEligible, lang)
                      : pick(UI_COPY.statNotEligible, lang)}
                  </span>
                </>
              )}
            </p>
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white mt-1 leading-snug">
              {title}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{altTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={pick(UI_COPY.close, lang)}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <SchemeArtwork
          category={scheme.category}
          level={scheme.level}
          variant="wide"
          className="h-36 shrink-0"
        />

        <div className="p-6 space-y-8 flex-1">
          <div className="space-y-4">
            <div className={`px-4 py-3 rounded-lg border ${catTheme.benefitSurface}`}>
              <p className={`text-xs font-medium ${catTheme.accentText}`}>
                {lang === 'ta' ? 'முக்கிய நன்மை' : 'Key benefit'}
              </p>
              <p className="text-base font-semibold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                {benefit}
              </p>
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{summary}</p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {canSpeak && (
                <button
                  type="button"
                  onClick={handleToggleSpeech}
                  aria-pressed={speaking}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    speaking
                      ? 'border-teal-700 bg-teal-50 text-teal-800 dark:border-teal-400 dark:bg-teal-950/50 dark:text-teal-200'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {speaking ? <Square className="w-3.5 h-3.5 fill-current" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>
                    {speaking
                      ? lang === 'ta'
                        ? 'நிறுத்து'
                        : 'Stop reading'
                      : lang === 'ta'
                        ? 'உரக்கப் படி'
                        : 'Read aloud'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleCopyDetails()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>
                  {copied
                    ? lang === 'ta'
                      ? 'நகலெடுக்கப்பட்டது'
                      : 'Copied'
                    : lang === 'ta'
                      ? 'விவரங்களை நகலெடு'
                      : 'Copy details'}
                </span>
              </button>
              {onToggleCompare && (
                <button
                  type="button"
                  onClick={() => onToggleCompare(scheme.slug)}
                  aria-pressed={isCompared}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    isCompared
                      ? 'border-teal-700 bg-teal-50 text-teal-800 dark:border-teal-400 dark:bg-teal-950/50 dark:text-teal-200'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <GitCompareArrows className="w-3.5 h-3.5" />
                  <span>
                    {isCompared
                      ? lang === 'ta'
                        ? 'ஒப்பீட்டில் உள்ளது'
                        : 'Comparing'
                      : lang === 'ta'
                        ? 'ஒப்பிடு'
                        : 'Compare'}
                  </span>
                </button>
              )}
            </div>
          </div>

          {evaluation && !evaluation.eligible && evaluation.reasons.length > 0 && (
            <section className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              <h3 className="text-sm font-semibold text-rose-700 dark:text-rose-400">
                {pick(UI_COPY.whyNotEligible, lang)}
              </h3>
              <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
                {evaluation.reasons.map((r) => (
                  <li key={r.code}>{lang === 'ta' ? r.ta : r.en}</li>
                ))}
              </ul>
            </section>
          )}

          {/* Eligibility rules definition list */}
          <section className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {pick(UI_COPY.eligibilityRules, lang)}
            </h3>
            <dl className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">{pick(UI_COPY.department, lang)}</dt>
                <dd className="text-right text-slate-900 dark:text-slate-100 font-medium">{department}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">{pick(UI_COPY.residency, lang)}</dt>
                <dd className="text-right text-slate-900 dark:text-slate-100 font-medium">
                  {scheme.stateRequirement === 'Tamil Nadu'
                    ? pick(UI_COPY.stateTn, lang)
                    : pick(UI_COPY.anyState, lang)}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">{pick(UI_COPY.ageRange, lang)}</dt>
                <dd className="text-right text-slate-900 dark:text-slate-100 font-medium tabular-nums">
                  {scheme.minAge}–{scheme.maxAge} {pick(UI_COPY.years, lang)}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">{pick(UI_COPY.maxIncome, lang)}</dt>
                <dd className="text-right text-slate-900 dark:text-slate-100 font-medium tabular-nums">
                  {formatInr(scheme.maxIncome)}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">{pick(UI_COPY.gender, lang)}</dt>
                <dd className="text-right text-slate-900 dark:text-slate-100 font-medium">
                  {scheme.genders.length === 0
                    ? pick(UI_COPY.allGroups, lang)
                    : scheme.genders.map((g) => pick(GENDER_LABELS[g], lang)).join(', ')}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">{pick(UI_COPY.occupation, lang)}</dt>
                <dd className="text-right text-slate-900 dark:text-slate-100 font-medium">
                  {scheme.occupations.length === 0
                    ? pick(UI_COPY.allGroups, lang)
                    : scheme.occupations.map((o) => pick(OCCUPATION_LABELS[o], lang)).join(', ')}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">{pick(UI_COPY.category, lang)}</dt>
                <dd className="text-right text-slate-900 dark:text-slate-100 font-medium">
                  {scheme.communities.length === 0
                    ? pick(UI_COPY.allGroups, lang)
                    : scheme.communities.join(', ')}
                </dd>
              </div>
              {scheme.helpline && (
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400">{pick(UI_COPY.helpline, lang)}</dt>
                  <dd className="text-right font-mono text-slate-900 dark:text-slate-100">
                    {scheme.helpline}
                  </dd>
                </div>
              )}
            </dl>
          </section>

          {/* Interactive document checklist */}
          <section className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                {pick(UI_COPY.docChecklist, lang)}
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {UI_COPY.docsReady(readyCount, scheme.requiredDocs.length, lang)}
              </span>
            </div>
            <ReadinessBar ready={readyCount} total={scheme.requiredDocs.length} />
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {scheme.requiredDocs.map((docId) => {
                const hasDoc = ownedDocs.has(docId);
                return (
                  <li key={docId} className="py-2.5 flex items-center justify-between gap-3">
                    <label className="flex items-center gap-3 text-sm text-slate-800 dark:text-slate-200 cursor-pointer flex-1">
                      <input
                        type="checkbox"
                        checked={hasDoc}
                        disabled={!onToggleDoc}
                        onChange={() => onToggleDoc?.(docId)}
                        className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-teal-700 focus:ring-teal-600"
                      />
                      <span>{pick(DOCUMENT_LABELS[docId], lang)}</span>
                    </label>
                    <span
                      className={`text-xs font-medium inline-flex items-center gap-1 shrink-0 ${
                        hasDoc
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {hasDoc && <Check className="w-3.5 h-3.5" />}
                      {hasDoc ? pick(UI_COPY.have, lang) : pick(UI_COPY.missing, lang)}
                    </span>
                  </li>
                );
              })}
            </ul>
            {readyCount < scheme.requiredDocs.length && (
              <Link
                to="/toolkit?tab=docs"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline pt-1"
              >
                <span>
                  {lang === 'ta'
                    ? 'இல்லாத ஆவணங்களை எங்கு பெறுவது'
                    : 'Where to get missing docs'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </section>

          {/* How to apply */}
          {steps.length > 0 && (
            <section className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                {pick(UI_COPY.howToApply, lang)}
              </h3>
              <ol className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {steps.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <span className="font-mono text-xs font-semibold tabular-nums w-6 h-6 rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 inline-flex items-center justify-center shrink-0 mt-0.5">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="flex-1">{step}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>

        <div className="sticky bottom-0 bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 px-6 py-4 flex flex-wrap items-center gap-3">
          {safeUrl && (
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 transition-colors whitespace-nowrap"
            >
              <span>{pick(UI_COPY.officialPortal, lang)}</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
          <button
            type="button"
            onClick={() => onToggleBookmark(scheme)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current text-teal-700 dark:text-teal-400' : ''}`} />
            <span>{isBookmarked ? pick(UI_COPY.saved, lang) : pick(UI_COPY.save, lang)}</span>
          </button>
          <Link
            to={`/studio?scheme=${encodeURIComponent(scheme.slug)}`}
            onClick={onClose}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Layers className="w-4 h-4" />
            <span>{pick(UI_COPY.createPoster, lang)}</span>
          </Link>
        </div>
      </aside>
    </div>
  );
}
