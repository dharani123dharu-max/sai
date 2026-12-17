import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, formatFirestoreUserMessage, googleProvider } from '../lib/firebase';
import {
  addBookmark,
  checkIsAdmin,
  ensureUserDocument,
  fetchBookmarks,
  fetchPublishedSchemes,
  fetchSavedProfile,
  removeBookmark,
  saveCitizenProfile,
  updateBookmark,
} from '../lib/store';
import { DEFAULT_SCHEMES } from '../data/defaultSchemes';
import type {
  BookmarkStatus,
  CitizenProfileInput,
  Language,
  Scheme,
  SchemeBookmark,
  Theme,
} from '../types';

interface ToastState {
  id: number;
  kind: 'info' | 'success' | 'error';
  text: string;
}

interface AppContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  theme: Theme;
  toggleTheme: () => void;
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  adminChecked: boolean;
  signInWithGoogle: () => Promise<boolean>;
  signOutUser: () => Promise<void>;
  schemes: Scheme[];
  schemesLoading: boolean;
  isFromFirestore: boolean;
  refreshSchemes: () => Promise<void>;
  bookmarks: SchemeBookmark[];
  bookmarkIds: Set<string>;
  toggleBookmark: (scheme: Scheme) => Promise<void>;
  changeBookmark: (schemeId: string, status: BookmarkStatus, note: string) => Promise<void>;
  savedProfile: CitizenProfileInput | null;
  persistProfile: (profile: CitizenProfileInput) => Promise<boolean>;
  toast: ToastState | null;
  showToast: (text: string, kind?: ToastState['kind']) => void;
  dismissToast: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function readInitialLang(): Language {
  try {
    return localStorage.getItem('sf_lang') === 'ta' ? 'ta' : 'en';
  } catch {
    return 'en';
  }
}

function readInitialTheme(): Theme {
  try {
    const stored = localStorage.getItem('sf_theme');
    if (stored === 'dark' || stored === 'light') return stored;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(readInitialLang);
  const [theme, setTheme] = useState<Theme>(readInitialTheme);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminChecked, setAdminChecked] = useState(false);

  const [schemes, setSchemes] = useState<Scheme[]>(DEFAULT_SCHEMES);
  const [schemesLoading, setSchemesLoading] = useState(false);
  const [isFromFirestore, setIsFromFirestore] = useState(false);

  const [bookmarks, setBookmarks] = useState<SchemeBookmark[]>([]);
  const [savedProfile, setSavedProfile] = useState<CitizenProfileInput | null>(null);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimer = useRef<number | null>(null);
  const langRef = useRef(lang);
  langRef.current = lang;

  const showToast = useCallback((text: string, kind: ToastState['kind'] = 'info') => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), kind, text });
    toastTimer.current = window.setTimeout(() => setToast(null), 4200);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast(null);
  }, []);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    document.documentElement.lang = next;
    try {
      localStorage.setItem('sf_lang', next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: Theme = prev === 'dark' ? 'light' : 'dark';
      document.documentElement.classList.toggle('dark', next === 'dark');
      try {
        localStorage.setItem('sf_theme', next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const refreshSchemes = useCallback(async () => {
    try {
      const result = await fetchPublishedSchemes();
      setSchemes(result.schemes);
      setIsFromFirestore(result.isFromFirestore);
    } catch (error) {
      showToast(formatFirestoreUserMessage(error, langRef.current), 'error');
    } finally {
      setSchemesLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    void refreshSchemes();
  }, [refreshSchemes]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setIsAdmin(false);
        setAdminChecked(true);
        setBookmarks([]);
        setSavedProfile(null);
        return;
      }

      setAdminChecked(false);
      try {
        await ensureUserDocument(nextUser, langRef.current);
        const [adminStatus, loadedBookmarks, loadedProfile] = await Promise.all([
          checkIsAdmin(nextUser),
          nextUser.emailVerified ? fetchBookmarks(nextUser.uid) : Promise.resolve([]),
          nextUser.emailVerified ? fetchSavedProfile(nextUser.uid) : Promise.resolve(null),
        ]);
        setIsAdmin(adminStatus);
        setBookmarks(loadedBookmarks);
        setSavedProfile(loadedProfile);
      } catch (error) {
        showToast(formatFirestoreUserMessage(error, langRef.current), 'error');
      } finally {
        setAdminChecked(true);
      }
    });
    return unsubscribe;
  }, [showToast]);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user) {
        showToast(
          langRef.current === 'ta'
            ? `${cred.user.displayName || cred.user.email} ஆக உள்நுழைந்தீர்கள்.`
            : `Signed in as ${cred.user.displayName || cred.user.email}.`,
          'success',
        );
        return true;
      }
      return false;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('popup-closed-by-user')) return false;
      showToast(
        langRef.current === 'ta'
          ? 'Google உள்நுழைவு தோல்வியடைந்தது. பாப்-அப் அனுமதியைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.'
          : 'Google sign-in failed. Please allow pop-ups and try again.',
        'error',
      );
      return false;
    }
  }, [showToast]);

  const signOutUser = useCallback(async () => {
    try {
      await signOut(auth);
      showToast(
        langRef.current === 'ta' ? 'வெற்றிகரமாக வெளியேறினீர்கள்.' : 'Signed out.',
        'info',
      );
    } catch {
      showToast(
        langRef.current === 'ta' ? 'வெளியேறுவதில் பிழை ஏற்பட்டது.' : 'Could not sign out.',
        'error',
      );
    }
  }, [showToast]);

  const bookmarkIds = useMemo(() => new Set(bookmarks.map((b) => b.schemeId)), [bookmarks]);

  const toggleBookmark = useCallback(
    async (scheme: Scheme) => {
      if (!user || !user.emailVerified) {
        showToast(
          langRef.current === 'ta'
            ? 'திட்டங்களைச் சேமிக்க Google கணக்கில் உள்நுழையவும்.'
            : 'Sign in with Google to save schemes across devices.',
          'info',
        );
        return;
      }
      try {
        if (bookmarkIds.has(scheme.slug)) {
          await removeBookmark(user.uid, scheme.slug);
          setBookmarks((prev) => prev.filter((b) => b.schemeId !== scheme.slug));
          showToast(
            langRef.current === 'ta' ? 'சேமித்த பட்டியலிலிருந்து நீக்கப்பட்டது.' : 'Removed from saved schemes.',
            'info',
          );
        } else {
          await addBookmark(user.uid, scheme);
          setBookmarks((prev) => [
            ...prev,
            {
              userId: user.uid,
              schemeId: scheme.slug,
              schemeNameEn: scheme.nameEn,
              schemeNameTa: scheme.nameTa,
              status: 'bookmarked',
              note: '',
            },
          ]);
          showToast(
            langRef.current === 'ta' ? 'திட்டம் சேமிக்கப்பட்டது.' : 'Scheme saved to your account.',
            'success',
          );
        }
      } catch (error) {
        showToast(formatFirestoreUserMessage(error, langRef.current), 'error');
      }
    },
    [bookmarkIds, showToast, user],
  );

  const changeBookmark = useCallback(
    async (schemeId: string, status: BookmarkStatus, note: string) => {
      if (!user || !user.emailVerified) return;
      try {
        await updateBookmark(user.uid, schemeId, status, note);
        setBookmarks((prev) =>
          prev.map((b) => (b.schemeId === schemeId ? { ...b, status, note } : b)),
        );
        showToast(
          langRef.current === 'ta' ? 'நிலை புதுப்பிக்கப்பட்டது.' : 'Application tracker updated.',
          'success',
        );
      } catch (error) {
        showToast(formatFirestoreUserMessage(error, langRef.current), 'error');
      }
    },
    [showToast, user],
  );

  const persistProfile = useCallback(
    async (profile: CitizenProfileInput): Promise<boolean> => {
      if (!user || !user.emailVerified) {
        showToast(
          langRef.current === 'ta'
            ? 'சுயவிவரத்தைச் சேமிக்க Google கணக்கில் உள்நுழையவும்.'
            : 'Sign in with Google to save your profile.',
          'info',
        );
        return false;
      }
      try {
        await ensureUserDocument(user, langRef.current);
        await saveCitizenProfile(user.uid, profile);
        setSavedProfile(profile);
        showToast(
          langRef.current === 'ta'
            ? 'சுயவிவரம் கணக்கில் சேமிக்கப்பட்டது.'
            : 'Profile saved to your account.',
          'success',
        );
        return true;
      } catch (error) {
        showToast(formatFirestoreUserMessage(error, langRef.current), 'error');
        return false;
      }
    },
    [showToast, user],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      lang,
      setLang,
      theme,
      toggleTheme,
      user,
      authReady,
      isAdmin,
      adminChecked,
      signInWithGoogle,
      signOutUser,
      schemes,
      schemesLoading,
      isFromFirestore,
      refreshSchemes,
      bookmarks,
      bookmarkIds,
      toggleBookmark,
      changeBookmark,
      savedProfile,
      persistProfile,
      toast,
      showToast,
      dismissToast,
    }),
    [
      adminChecked,
      authReady,
      bookmarkIds,
      bookmarks,
      changeBookmark,
      dismissToast,
      isAdmin,
      isFromFirestore,
      lang,
      persistProfile,
      refreshSchemes,
      savedProfile,
      schemes,
      schemesLoading,
      setLang,
      showToast,
      signInWithGoogle,
      signOutUser,
      theme,
      toast,
      toggleBookmark,
      toggleTheme,
      user,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
