import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, Moon, Sun, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { pick, UI_COPY } from '../i18n/translations';
import { isSafeHttpsUrl } from '../lib/validation';
import { CivicDivider } from './SchemeArtwork';

type BackdropTone = 'teal' | 'sand' | 'sage' | 'lapis';

const BACKDROP_OPTIONS: { id: BackdropTone; labelEn: string; labelTa: string; swatch: string }[] = [
  { id: 'teal', labelEn: 'Teal', labelTa: 'நீலப்பச்சை', swatch: 'bg-teal-600' },
  { id: 'sand', labelEn: 'Warm sand', labelTa: 'மணல் நிறம்', swatch: 'bg-amber-600' },
  { id: 'sage', labelEn: 'Paddy sage', labelTa: 'இளம்பச்சை', swatch: 'bg-emerald-600' },
  { id: 'lapis', labelEn: 'Coastal blue', labelTa: 'கடல் நீலம்', swatch: 'bg-blue-700' },
];

function readInitialBackdrop(): BackdropTone {
  try {
    const stored = localStorage.getItem('sf_backdrop');
    if (stored === 'teal' || stored === 'sand' || stored === 'sage' || stored === 'lapis') {
      return stored;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'teal';
}

export function Layout({ children }: { children: ReactNode }) {
  const {
    lang,
    setLang,
    theme,
    toggleTheme,
    user,
    authReady,
    isAdmin,
    signInWithGoogle,
    signOutUser,
    toast,
    dismissToast,
  } = useApp();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [backdrop, setBackdrop] = useState<BackdropTone>(readInitialBackdrop);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const location = useLocation();

  useEffect(() => {
    document.documentElement.setAttribute('data-backdrop', backdrop);
    try {
      localStorage.setItem('sf_backdrop', backdrop);
    } catch {
      // Ignore storage quota errors
    }
  }, [backdrop]);

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  const navItems = [
    { to: '/', label: pick(UI_COPY.navFinder, lang), end: true },
    { to: '/toolkit', label: pick(UI_COPY.navToolkit, lang), end: false },
    { to: '/studio', label: pick(UI_COPY.navStudio, lang), end: false },
    { to: '/saved', label: pick(UI_COPY.navSaved, lang), end: false },
    { to: '/admin', label: pick(UI_COPY.navAdmin, lang), end: false },
  ];

  const firstName =
    user?.displayName?.trim().split(/\s+/)[0] || user?.email?.split('@')[0] || 'Account';
  const safeAvatar = user?.photoURL && isSafeHttpsUrl(user.photoURL) ? user.photoURL : null;

  return (
    <div className="min-h-screen flex flex-col civic-canvas text-slate-900 dark:text-slate-100">
      {/* Subtle civic architectural top accent bar */}
      <div
        aria-hidden="true"
        className="h-1 w-full bg-gradient-to-r from-teal-800 via-teal-600 to-amber-500 dark:from-teal-500 dark:via-emerald-400 dark:to-amber-400 print:hidden"
      />

      {/* Strict 3-zone, single-row Top Bar Contract */}
      <header className="sticky top-0 z-40 h-16 bg-white/80 dark:bg-slate-950/75 backdrop-blur-md border-b border-slate-900/10 dark:border-white/10 print:hidden">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <Link
            to="/"
            className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 hover:text-teal-700 dark:hover:text-teal-400 transition-colors"
          >
            {pick(UI_COPY.brand, lang)}
          </Link>

          {/* Zone 2: 4 concise single-line text navigation links */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative py-5 whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'text-teal-700 dark:text-teal-400 after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-teal-700 dark:after:bg-teal-400'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3: Single primary action (plus mobile menu toggle on small screens) */}
          <div className="flex items-center gap-2 shrink-0">
            {!authReady ? (
              <div className="h-9 w-24 rounded-lg bg-slate-100 dark:bg-slate-800" aria-hidden="true" />
            ) : user ? (
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  {safeAvatar ? (
                    <img
                      src={safeAvatar}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-5 h-5 rounded-full object-cover shrink-0"
                    />
                  ) : (
                    <span className="w-5 h-5 rounded-full bg-teal-700 text-white text-xs font-semibold inline-flex items-center justify-center shrink-0">
                      {firstName.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <span className="max-w-28 truncate">{firstName}</span>
                  <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-60 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg py-2 z-50"
                  >
                    <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {user.displayName || firstName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {user.email}
                      </p>
                      {isAdmin && (
                        <p className="text-xs font-medium text-teal-700 dark:text-teal-400 mt-1">
                          {lang === 'ta' ? 'நிர்வாகி அணுகல்' : 'Administrator'}
                        </p>
                      )}
                    </div>
                    <Link
                      role="menuitem"
                      to="/saved"
                      className="block px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      {pick(UI_COPY.navSaved, lang)}
                    </Link>
                    <Link
                      role="menuitem"
                      to="/studio"
                      className="block px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      {pick(UI_COPY.navStudio, lang)}
                    </Link>
                    {isAdmin && (
                      <Link
                        role="menuitem"
                        to="/admin"
                        className="block px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        {pick(UI_COPY.navAdmin, lang)}
                      </Link>
                    )}
                    <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                    <button
                      role="menuitem"
                      type="button"
                      onClick={() => void signOutUser()}
                      className="w-full text-left px-4 py-2 text-sm text-rose-700 dark:text-rose-400 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-2"
                    >
                      <LogOut className="w-4 h-4" />
                      {pick(UI_COPY.signOut, lang)}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="px-4 py-2 text-sm font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 transition-colors whitespace-nowrap shrink-0"
              >
                {pick(UI_COPY.signIn, lang)}
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="md:hidden p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-3 space-y-1 print:hidden">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `block px-3 py-2.5 rounded-lg text-sm font-medium ${
                  isActive
                    ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </div>
      )}

      {/* Workspace utility strip (language, backdrop color & theme controls kept outside header) */}
      <div className="border-b border-slate-900/10 dark:border-white/10 bg-white/55 dark:bg-slate-950/45 backdrop-blur-sm print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-700 dark:text-slate-300">
          <p className="truncate">{pick(UI_COPY.sampleNotice, lang)}</p>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div
              role="group"
              aria-label={lang === 'ta' ? 'பின்னணி நிறம்' : 'Background color'}
              className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-md bg-white/80 dark:bg-slate-900/80 border border-slate-900/10 dark:border-white/10"
            >
              {BACKDROP_OPTIONS.map((opt) => {
                const active = backdrop === opt.id;
                const label = lang === 'ta' ? opt.labelTa : opt.labelEn;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    title={label}
                    aria-label={`${lang === 'ta' ? 'பின்னணி' : 'Background'}: ${label}`}
                    aria-pressed={active}
                    onClick={() => setBackdrop(opt.id)}
                    className={`w-3.5 h-3.5 rounded-[3px] transition-transform hover:scale-110 ${opt.swatch} ${
                      active
                        ? 'ring-2 ring-offset-1 ring-slate-900 dark:ring-white dark:ring-offset-slate-900'
                        : 'opacity-75 hover:opacity-100'
                    }`}
                  />
                );
              })}
            </div>
            <div
              role="group"
              aria-label="Language"
              className="inline-flex items-center p-0.5 rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  lang === 'en'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang('ta')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  lang === 'ta'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                தமிழ்
              </button>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5" />
                  <span>{pick(UI_COPY.lightMode, lang)}</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" />
                  <span>{pick(UI_COPY.darkMode, lang)}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Main content */}
      <main className="flex-1">{children}</main>

      {/* Quiet institutional footer */}
      <footer className="bg-white/60 dark:bg-slate-950/55 backdrop-blur-sm border-t border-slate-900/10 dark:border-white/10 mt-20 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <CivicDivider />
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-700 dark:text-slate-300">
          <p>{pick(UI_COPY.footerNote, lang)}</p>
          <div className="flex items-center gap-5 shrink-0">
            <Link to="/" className="hover:text-slate-900 dark:hover:text-slate-200 whitespace-nowrap">
              {pick(UI_COPY.navFinder, lang)}
            </Link>
            <Link to="/toolkit" className="hover:text-slate-900 dark:hover:text-slate-200 whitespace-nowrap">
              {pick(UI_COPY.navToolkit, lang)}
            </Link>
            <Link to="/studio" className="hover:text-slate-900 dark:hover:text-slate-200 whitespace-nowrap">
              {pick(UI_COPY.navStudio, lang)}
            </Link>
            <Link to="/saved" className="hover:text-slate-900 dark:hover:text-slate-200 whitespace-nowrap">
              {pick(UI_COPY.navSaved, lang)}
            </Link>
            <Link to="/admin/login" className="hover:text-slate-900 dark:hover:text-slate-200 whitespace-nowrap">
              {pick(UI_COPY.navAdmin, lang)}
            </Link>
          </div>
        </div>
      </footer>

      {/* Toast notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm rounded-xl border px-4 py-3 shadow-lg flex items-start gap-3 text-sm bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 print:hidden"
        >
          <span
            className={`font-semibold shrink-0 ${
              toast.kind === 'error'
                ? 'text-rose-700 dark:text-rose-400'
                : toast.kind === 'success'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-teal-700 dark:text-teal-400'
            }`}
          >
            {toast.kind === 'error' ? 'Error:' : toast.kind === 'success' ? 'Done:' : 'Note:'}
          </span>
          <span className="leading-snug">{toast.text}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="ml-auto text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
