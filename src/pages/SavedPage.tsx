import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Layers, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  ALL_BOOKMARK_STATUSES,
  formatInr,
  LIMITS,
} from '../lib/validation';
import {
  DOCUMENT_LABELS,
  GENDER_LABELS,
  OCCUPATION_LABELS,
  pick,
  STATUS_LABELS,
  UI_COPY,
} from '../i18n/translations';
import { deletePosterDraft, fetchPosters } from '../lib/store';
import { formatFirestoreUserMessage } from '../lib/firebase';
import { sanitizeSvg } from '../lib/svgUtils';
import { SchemeArtwork } from '../components/SchemeArtwork';
import type { BookmarkStatus, PosterDraft } from '../types';

export function SavedPage() {
  const {
    lang,
    user,
    authReady,
    isAdmin,
    signInWithGoogle,
    schemes,
    bookmarks,
    toggleBookmark,
    changeBookmark,
    savedProfile,
    showToast,
  } = useApp();

  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [statusDrafts, setStatusDrafts] = useState<Record<string, BookmarkStatus>>({});
  const [posters, setPosters] = useState<PosterDraft[]>([]);
  const [postersLoading, setPostersLoading] = useState(false);

  useEffect(() => {
    const nextNotes: Record<string, string> = {};
    const nextStatuses: Record<string, BookmarkStatus> = {};
    for (const b of bookmarks) {
      nextNotes[b.schemeId] = b.note;
      nextStatuses[b.schemeId] = b.status;
    }
    setNoteDrafts(nextNotes);
    setStatusDrafts(nextStatuses);
  }, [bookmarks]);

  const loadPosters = useCallback(async () => {
    if (!user || !user.emailVerified) {
      setPosters([]);
      return;
    }
    setPostersLoading(true);
    try {
      setPosters(await fetchPosters(user.uid));
    } catch (error) {
      showToast(formatFirestoreUserMessage(error, lang), 'error');
    } finally {
      setPostersLoading(false);
    }
  }, [lang, showToast, user]);

  useEffect(() => {
    if (!authReady) return;
    void loadPosters();
  }, [authReady, loadPosters]);

  if (!authReady) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <p className="text-sm text-slate-500 dark:text-slate-400">Loading account...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <SchemeArtwork category="Education" level="state" variant="wide" className="h-32" />
          <div className="p-8 space-y-5">
            <div className="space-y-2">
              <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
                {lang === 'ta' ? 'உங்கள் சேமித்த பணியிடம்' : 'Your saved workspace'}
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {lang === 'ta'
                  ? 'உங்கள் தகுதிச் சுயவிவரம், சேமித்த திட்டங்கள், விண்ணப்ப நிலை மற்றும் SVG சுவரொட்டி வரைவுகளை எல்லா சாதனங்களிலும் பாதுகாக்க Google கணக்கில் உள்நுழையவும்.'
                  : 'Sign in with Google to keep your eligibility profile, bookmarked schemes, application status notes, and SVG poster drafts synced across devices.'}
              </p>
            </div>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 transition-colors"
          >
            {lang === 'ta' ? 'Google மூலம் உள்நுழை' : 'Continue with Google'}
          </button>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {lang === 'ta'
              ? 'உள்நுழையாமல் தகுதியைச் சரிபார்க்க '
              : 'You can always check scheme eligibility without signing in on the '}
            <Link to="/" className="text-teal-700 dark:text-teal-400 hover:underline">
              {pick(UI_COPY.navFinder, lang)}
            </Link>
            .
          </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-10">
      <section className="space-y-1 pb-6 border-b border-slate-200 dark:border-slate-800">
        <p className="text-xs text-slate-500 dark:text-slate-400">{user.email}</p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
          {lang === 'ta' ? 'சேமித்தவை மற்றும் கண்காணிப்பு' : 'Saved profile & tracker'}
        </h1>
      </section>

      {/* Saved profile */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {lang === 'ta' ? 'சேமித்த தகுதிச் சுயவிவரம்' : 'Saved eligibility profile'}
          </h2>
          {savedProfile && (
            <Link
              to="/?loadProfile=1"
              className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800 whitespace-nowrap"
            >
              {lang === 'ta' ? 'திட்ட தேடலில் ஏற்று' : 'Load in Finder'}
            </Link>
          )}
        </div>

        {!savedProfile ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {lang === 'ta'
                ? 'நீங்கள் இன்னும் சுயவிவரத்தைச் சேமிக்கவில்லை.'
                : 'No profile saved yet. Fill out your details on the Finder page and click Save profile.'}
            </p>
            <Link
              to="/"
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              {pick(UI_COPY.navFinder, lang)}
            </Link>
          </div>
        ) : (
          <dl className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800 text-sm">
            <div className="p-4">
              <dt className="text-xs text-slate-500 dark:text-slate-400">{pick(UI_COPY.age, lang)}</dt>
              <dd className="font-semibold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                {savedProfile.age}
              </dd>
            </div>
            <div className="p-4">
              <dt className="text-xs text-slate-500 dark:text-slate-400">{pick(UI_COPY.income, lang)}</dt>
              <dd className="font-semibold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                {formatInr(savedProfile.income)}
              </dd>
            </div>
            <div className="p-4">
              <dt className="text-xs text-slate-500 dark:text-slate-400">{pick(UI_COPY.gender, lang)}</dt>
              <dd className="font-semibold text-slate-900 dark:text-white mt-0.5">
                {pick(GENDER_LABELS[savedProfile.gender], lang)}
              </dd>
            </div>
            <div className="p-4">
              <dt className="text-xs text-slate-500 dark:text-slate-400">{pick(UI_COPY.occupation, lang)}</dt>
              <dd className="font-semibold text-slate-900 dark:text-white mt-0.5">
                {pick(OCCUPATION_LABELS[savedProfile.occupation], lang)}
              </dd>
            </div>
            <div className="p-4">
              <dt className="text-xs text-slate-500 dark:text-slate-400">{pick(UI_COPY.category, lang)}</dt>
              <dd className="font-semibold text-slate-900 dark:text-white mt-0.5">
                {savedProfile.category}
              </dd>
            </div>
            <div className="p-4">
              <dt className="text-xs text-slate-500 dark:text-slate-400">{pick(UI_COPY.state, lang)}</dt>
              <dd className="font-semibold text-slate-900 dark:text-white mt-0.5">
                {savedProfile.state === 'Tamil Nadu'
                  ? pick(UI_COPY.stateTn, lang)
                  : pick(UI_COPY.stateOther, lang)}
              </dd>
            </div>
          </dl>
        )}
        {savedProfile && savedProfile.documents.length > 0 && (
          <p className="text-xs text-slate-600 dark:text-slate-400">
            <span className="font-medium text-slate-800 dark:text-slate-200">
              {pick(UI_COPY.docsOwned, lang)}:{' '}
            </span>
            {savedProfile.documents.map((d) => pick(DOCUMENT_LABELS[d], lang)).join(' · ')}
          </p>
        )}
      </section>

      {/* Bookmarked schemes tracker */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {lang === 'ta' ? 'சேமித்த திட்டங்கள்' : 'Bookmarked schemes'}
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {bookmarks.length}
          </span>
        </div>

        {bookmarks.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-sm text-slate-600 dark:text-slate-300">
            {lang === 'ta'
              ? 'நீங்கள் இன்னும் எந்தத் திட்டத்தையும் சேமிக்கவில்லை.'
              : 'No bookmarked schemes yet. Click Save on any scheme in the Finder to track your application progress.'}
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
            {bookmarks.map((bm) => {
              const matchedScheme = schemes.find((s) => s.slug === bm.schemeId);
              const draftStatus = statusDrafts[bm.schemeId] ?? bm.status;
              const draftNote = noteDrafts[bm.schemeId] ?? bm.note;
              const dirty = draftStatus !== bm.status || draftNote !== bm.note;
              const lockedApproved = bm.status === 'approved' && !isAdmin;

              return (
                <div key={bm.schemeId} className="p-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      {matchedScheme && (
                        <div className="hidden sm:block shrink-0">
                          <SchemeArtwork
                            category={matchedScheme.category}
                            level={matchedScheme.level}
                            variant="thumb"
                            className="w-12 h-12 rounded-lg"
                          />
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
                          {lang === 'ta' ? bm.schemeNameTa : bm.schemeNameEn}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {lang === 'ta' ? bm.schemeNameEn : bm.schemeNameTa}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        aria-label={`Status for ${bm.schemeNameEn}`}
                        value={draftStatus}
                        disabled={lockedApproved}
                        onChange={(e) =>
                          setStatusDrafts((prev) => ({
                            ...prev,
                            [bm.schemeId]: e.target.value as BookmarkStatus,
                          }))
                        }
                        className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white disabled:opacity-70"
                      >
                        {ALL_BOOKMARK_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {pick(STATUS_LABELS[st], lang)}
                          </option>
                        ))}
                      </select>
                      <Link
                        to={`/studio?scheme=${encodeURIComponent(bm.schemeId)}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>{pick(UI_COPY.createPoster, lang)}</span>
                      </Link>
                      {matchedScheme && (
                        <button
                          type="button"
                          onClick={() => void toggleBookmark(matchedScheme)}
                          aria-label={`Remove ${bm.schemeNameEn}`}
                          className="p-1.5 rounded-lg text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <input
                      type="text"
                      value={draftNote}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({
                          ...prev,
                          [bm.schemeId]: e.target.value.slice(0, LIMITS.noteMax),
                        }))
                      }
                      placeholder={
                        lang === 'ta'
                          ? 'தனிப்பட்ட குறிப்பு சேர்க்கவும் (எ.கா. விண்ணப்ப எண், தேதி)...'
                          : 'Add a personal note (e.g. reference number, camp date, pending document)...'
                      }
                      className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      disabled={!dirty}
                      onClick={() => void changeBookmark(bm.schemeId, draftStatus, draftNote)}
                      className="px-3.5 py-1.5 text-xs font-medium rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 disabled:opacity-40 whitespace-nowrap"
                    >
                      {lang === 'ta' ? 'புதுப்பி' : 'Save update'}
                    </button>
                  </div>
                  {lockedApproved && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {lang === 'ta'
                        ? 'அங்கீகரிக்கப்பட்ட நிலை பூட்டப்பட்டுள்ளது; குறிப்புகளைத் திருத்தலாம்.'
                        : 'Approved status is locked; you can still update your personal note.'}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Saved posters */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {lang === 'ta' ? 'சேமித்த SVG சுவரொட்டிகள்' : 'Saved SVG posters'}
          </h2>
          <Link
            to="/studio"
            className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
          >
            {lang === 'ta' ? 'சுவரொட்டி உருவாக்கிக்குச் செல்' : 'Open Poster Studio'}
          </Link>
        </div>

        {postersLoading ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Loading posters...</p>
        ) : posters.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {lang === 'ta' ? 'சேமித்த சுவரொட்டிகள் இல்லை.' : 'No saved poster drafts yet.'}
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {posters.map((poster) => {
              const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
                sanitizeSvg(poster.svgContent),
              )}`;
              return (
                <div
                  key={poster.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col"
                >
                  <div className="aspect-[4/3] bg-slate-100 dark:bg-slate-950 p-3 flex items-center justify-center">
                    <img src={src} alt={poster.title} className="max-w-full max-h-full object-contain" />
                  </div>
                  <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {poster.aspectRatio}
                      {poster.updatedAtLabel ? ` · ${poster.updatedAtLabel}` : ''}
                    </p>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {poster.title}
                    </h3>
                    <div className="flex items-center justify-between text-xs font-medium pt-1">
                      <Link
                        to={`/studio?poster=${encodeURIComponent(poster.id)}`}
                        className="text-teal-700 dark:text-teal-400 hover:underline"
                      >
                        {lang === 'ta' ? 'திருத்து' : 'Edit in Studio'}
                      </Link>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await deletePosterDraft(user.uid, poster.id);
                            setPosters((prev) => prev.filter((p) => p.id !== poster.id));
                          } catch (err) {
                            showToast(formatFirestoreUserMessage(err, lang), 'error');
                          }
                        }}
                        className="text-rose-700 dark:text-rose-400 hover:underline"
                      >
                        {lang === 'ta' ? 'நீக்கு' : 'Delete'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
