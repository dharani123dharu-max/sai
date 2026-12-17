import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  GitCompareArrows,
  Layers,
  LayoutGrid,
  List,
  Printer,
  Search,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { evaluateAllSchemes } from '../lib/eligibility';
import {
  ALL_CATEGORIES,
  ALL_COMMUNITIES,
  ALL_DOCUMENTS,
  ALL_GENDERS,
  ALL_OCCUPATIONS,
  formatInr,
  isSafeHttpsUrl,
  validateProfileInput,
  type ProfileValidationErrors,
} from '../lib/validation';
import {
  CATEGORY_LABELS,
  DOCUMENT_LABELS,
  GENDER_LABELS,
  OCCUPATION_LABELS,
  pick,
  UI_COPY,
} from '../i18n/translations';
import { CATEGORY_THEMES } from '../lib/categoryArt';
import {
  CivicDivider,
  ReadinessBar,
  ResilientPhoto,
  SchemeArtwork,
} from '../components/SchemeArtwork';
import { SchemeCompareModal } from '../components/SchemeCompareModal';
import { SchemeDetailDrawer } from '../components/SchemeDetailDrawer';
import {
  copyTextToClipboard,
  formatEligibilityReport,
  readLocalOwnedDocs,
  writeLocalOwnedDocs,
} from '../lib/localPrefs';
import type {
  CitizenProfileInput,
  Community,
  DocumentId,
  Gender,
  Occupation,
  Scheme,
  SchemeCategory,
  SchemeLevel,
  StateOption,
} from '../types';

type ResultTab = 'eligible' | 'not_eligible' | 'all';
type ViewMode = 'grid' | 'list';
type SortBy = 'default' | 'missing_docs' | 'max_income' | 'fewest_docs' | 'name';

const HERO_PHOTO = '/src/assets/images/hero_civic_courtyard_1797526050831.jpg';

interface PresetCard {
  id: string;
  labelEn: string;
  labelTa: string;
  metaEn: string;
  metaTa: string;
  photo: string;
  alt: string;
  fallbackCategory: SchemeCategory;
  fallbackLevel: SchemeLevel;
  profile: CitizenProfileInput;
}

const PRESETS: PresetCard[] = [
  {
    id: 'student-tn',
    labelEn: 'College Student · Tamil Nadu',
    labelTa: 'கல்லூரி மாணவி · தமிழ்நாடு',
    metaEn: 'Age 20 · ₹1.5L income · BC · Aadhaar',
    metaTa: 'வயது 20 · ₹1.5L வருமானம் · BC',
    photo: '/src/assets/images/spot_student_learning_1797526050877.jpg',
    alt: 'Sunlit South Indian university reading hall with arched windows',
    fallbackCategory: 'Education',
    fallbackLevel: 'state',
    profile: {
      age: 20,
      income: 150000,
      gender: 'female',
      occupation: 'student',
      category: 'BC',
      state: 'Tamil Nadu',
      documents: ['aadhaar'],
    },
  },
  {
    id: 'senior-tn',
    labelEn: 'Senior Citizen · Tamil Nadu',
    labelTa: 'மூத்த குடிமகன் · தமிழ்நாடு',
    metaEn: 'Age 65 · ₹60k income · SC · Aadhaar & ration',
    metaTa: 'வயது 65 · ₹60k வருமானம் · SC',
    photo: '/src/assets/images/spot_senior_home_1797526052732.jpg',
    alt: 'Peaceful South Indian courtyard verandah with carved stone pillar and brass lamp',
    fallbackCategory: 'Pension',
    fallbackLevel: 'state',
    profile: {
      age: 65,
      income: 60000,
      gender: 'male',
      occupation: 'retired',
      category: 'SC',
      state: 'Tamil Nadu',
      documents: ['aadhaar', 'ration_card'],
    },
  },
  {
    id: 'farmer-other',
    labelEn: 'Farmer · Other State',
    labelTa: 'விவசாயி · பிற மாநிலம்',
    metaEn: 'Age 40 · ₹90k income · OC · Aadhaar & patta',
    metaTa: 'வயது 40 · ₹90k வருமானம் · OC',
    photo: '/src/assets/images/spot_agriculture_fields_1797526052141.jpg',
    alt: 'Irrigated emerald green paddy fields in soft morning light',
    fallbackCategory: 'Agriculture',
    fallbackLevel: 'central',
    profile: {
      age: 40,
      income: 90000,
      gender: 'male',
      occupation: 'farmer',
      category: 'OC',
      state: 'Other',
      documents: ['aadhaar', 'land_patta'],
    },
  },
];

export function FinderPage() {
  const {
    lang,
    user,
    schemes,
    schemesLoading,
    isFromFirestore,
    bookmarkIds,
    toggleBookmark,
    savedProfile,
    persistProfile,
    showToast,
  } = useApp();

  const [searchParams, setSearchParams] = useSearchParams();
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Form inputs (unsubmitted draft)
  const [ageRaw, setAgeRaw] = useState('20');
  const [incomeRaw, setIncomeRaw] = useState('150000');
  const [gender, setGender] = useState<Gender>('female');
  const [occupation, setOccupation] = useState<Occupation>('student');
  const [category, setCategory] = useState<Community>('BC');
  const [stateOpt, setStateOpt] = useState<StateOption>('Tamil Nadu');
  const [documents, setDocuments] = useState<DocumentId[]>(() => readLocalOwnedDocs(['aadhaar']));
  const [errors, setErrors] = useState<ProfileValidationErrors>({});
  const [savingProfile, setSavingProfile] = useState(false);

  // Checked profile snapshot (null = browsing catalog before checking)
  const [checkedProfile, setCheckedProfile] = useState<CitizenProfileInput | null>(null);
  const [activeTab, setActiveTab] = useState<ResultTab>('eligible');

  // Catalog filters, sort, comparison & layout mode
  const [levelFilter, setLevelFilter] = useState<'all' | SchemeLevel>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | SchemeCategory>('all');
  const [queryText, setQueryText] = useState('');
  const [sortBy, setSortBy] = useState<SortBy>('default');
  const [nearMissOnly, setNearMissOnly] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  // Detail drawer
  const [selectedSchemeSlug, setSelectedSchemeSlug] = useState<string | null>(
    searchParams.get('scheme'),
  );

  // Load saved profile if user came from /saved?loadProfile=1
  useEffect(() => {
    if (searchParams.get('loadProfile') === '1' && savedProfile) {
      setAgeRaw(String(savedProfile.age));
      setIncomeRaw(String(savedProfile.income));
      setGender(savedProfile.gender);
      setOccupation(savedProfile.occupation);
      setCategory(savedProfile.category);
      setStateOpt(savedProfile.state);
      setDocuments(savedProfile.documents);
      setCheckedProfile(savedProfile);
      setActiveTab('eligible');
      setNearMissOnly(false);
      setErrors({});
      const next = new URLSearchParams(searchParams);
      next.delete('loadProfile');
      setSearchParams(next, { replace: true });
    }
  }, [savedProfile, searchParams, setSearchParams]);

  // Persist owned document ticks locally so ToolkitPage stays in sync
  useEffect(() => {
    writeLocalOwnedDocs(documents);
  }, [documents]);

  // Keyboard shortcut: press '/' outside inputs to jump to search
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const active = document.activeElement as HTMLElement | null;
      const tag = active?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || active?.isContentEditable) {
        return;
      }
      e.preventDefault();
      searchInputRef.current?.focus();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Keep checkedProfile.documents in sync when user ticks a checklist item
  const ownedDocsSet = useMemo(() => new Set(documents), [documents]);

  const effectiveCheckedProfile = useMemo<CitizenProfileInput | null>(() => {
    if (!checkedProfile) return null;
    return { ...checkedProfile, documents };
  }, [checkedProfile, documents]);

  const evaluations = useMemo(() => {
    if (!effectiveCheckedProfile) return null;
    return evaluateAllSchemes(schemes, effectiveCheckedProfile);
  }, [effectiveCheckedProfile, schemes]);

  const eligibleCount = useMemo(
    () => (evaluations ? evaluations.filter((e) => e.eligible).length : null),
    [evaluations],
  );
  const notEligibleCount = useMemo(
    () => (evaluations ? evaluations.filter((e) => !e.eligible).length : null),
    [evaluations],
  );
  const nearMissCount = useMemo(
    () => (evaluations ? evaluations.filter((e) => !e.eligible && e.reasons.length === 1).length : 0),
    [evaluations],
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<SchemeCategory, number> = {
      Education: 0,
      Health: 0,
      Agriculture: 0,
      Housing: 0,
      Pension: 0,
      Women: 0,
      Business: 0,
    };
    const pool = evaluations
      ? evaluations
          .filter((ev) => {
            if (activeTab === 'eligible') return ev.eligible;
            if (activeTab === 'not_eligible') return !ev.eligible;
            return true;
          })
          .map((ev) => ev.scheme)
      : schemes;
    for (const s of pool) {
      if (levelFilter === 'all' || s.level === levelFilter) {
        counts[s.category] = (counts[s.category] ?? 0) + 1;
      }
    }
    return counts;
  }, [activeTab, evaluations, levelFilter, schemes]);

  const visibleItems = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const matchesFilters = (s: Scheme) => {
      if (levelFilter !== 'all' && s.level !== levelFilter) return false;
      if (categoryFilter !== 'all' && s.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        s.nameEn.toLowerCase().includes(q) ||
        s.nameTa.toLowerCase().includes(q) ||
        s.benefitEn.toLowerCase().includes(q) ||
        s.benefitTa.toLowerCase().includes(q) ||
        s.departmentEn.toLowerCase().includes(q) ||
        s.summaryEn.toLowerCase().includes(q)
      );
    };

    const missingCount = (s: Scheme) => s.requiredDocs.filter((d) => !ownedDocsSet.has(d)).length;
    const comparePair = (a: Scheme, b: Scheme): number => {
      switch (sortBy) {
        case 'missing_docs':
          return missingCount(a) - missingCount(b) || a.requiredDocs.length - b.requiredDocs.length;
        case 'max_income':
          return b.maxIncome - a.maxIncome;
        case 'fewest_docs':
          return a.requiredDocs.length - b.requiredDocs.length;
        case 'name': {
          const nameA = lang === 'ta' ? a.nameTa : a.nameEn;
          const nameB = lang === 'ta' ? b.nameTa : b.nameEn;
          return nameA.localeCompare(nameB);
        }
        case 'default':
        default:
          return 0;
      }
    };

    if (evaluations) {
      const filtered = evaluations.filter((ev) => {
        if (activeTab === 'eligible' && !ev.eligible) return false;
        if (activeTab === 'not_eligible') {
          if (ev.eligible) return false;
          if (nearMissOnly && ev.reasons.length !== 1) return false;
        }
        return matchesFilters(ev.scheme);
      });
      if (sortBy === 'default') return filtered;
      return [...filtered].sort((a, b) => comparePair(a.scheme, b.scheme));
    }

    const catalog = schemes.filter(matchesFilters);
    const ordered = sortBy === 'default' ? catalog : [...catalog].sort(comparePair);
    return ordered.map((scheme) => ({
      scheme,
      evaluation: null,
    }));
  }, [
    activeTab,
    categoryFilter,
    evaluations,
    lang,
    levelFilter,
    nearMissOnly,
    ownedDocsSet,
    queryText,
    schemes,
    sortBy,
  ]);

  const compareSchemes = useMemo(
    () =>
      compareSlugs
        .map((slug) => schemes.find((s) => s.slug === slug))
        .filter((s): s is Scheme => Boolean(s)),
    [compareSlugs, schemes],
  );

  const selectedScheme = useMemo(
    () => (selectedSchemeSlug ? schemes.find((s) => s.slug === selectedSchemeSlug) ?? null : null),
    [schemes, selectedSchemeSlug],
  );

  const selectedEvaluation = useMemo(
    () =>
      selectedScheme && evaluations
        ? evaluations.find((e) => e.scheme.slug === selectedScheme.slug) ?? null
        : null,
    [evaluations, selectedScheme],
  );

  function toggleDocument(docId: DocumentId) {
    setDocuments((prev) =>
      prev.includes(docId) ? prev.filter((d) => d !== docId) : [...prev, docId],
    );
  }

  function handleCheck(e: FormEvent) {
    e.preventDefault();
    const validation = validateProfileInput(ageRaw, incomeRaw, lang);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});
    const snapshot: CitizenProfileInput = {
      age: validation.age,
      income: validation.income,
      gender,
      occupation,
      category,
      state: stateOpt,
      documents,
    };
    setCheckedProfile(snapshot);
    setActiveTab('eligible');
    setNearMissOnly(false);
  }

  function handleReset() {
    setAgeRaw('');
    setIncomeRaw('');
    setGender('female');
    setOccupation('student');
    setCategory('BC');
    setStateOpt('Tamil Nadu');
    setDocuments([]);
    setErrors({});
    setCheckedProfile(null);
    setLevelFilter('all');
    setCategoryFilter('all');
    setQueryText('');
    setSortBy('default');
    setNearMissOnly(false);
  }

  function applyPreset(profile: CitizenProfileInput, shouldScroll = false) {
    setAgeRaw(String(profile.age));
    setIncomeRaw(String(profile.income));
    setGender(profile.gender);
    setOccupation(profile.occupation);
    setCategory(profile.category);
    setStateOpt(profile.state);
    setDocuments([...profile.documents]);
    setErrors({});
    setCheckedProfile(profile);
    setActiveTab('eligible');
    setNearMissOnly(false);
    if (shouldScroll) {
      document.getElementById('scheme-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  async function handleSaveProfile() {
    const validation = validateProfileInput(ageRaw, incomeRaw, lang);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});
    setSavingProfile(true);
    await persistProfile({
      age: validation.age,
      income: validation.income,
      gender,
      occupation,
      category,
      state: stateOpt,
      documents,
    });
    setSavingProfile(false);
  }

  function clearFilters() {
    setLevelFilter('all');
    setCategoryFilter('all');
    setQueryText('');
    setSortBy('default');
    setNearMissOnly(false);
  }

  function toggleCompare(slug: string) {
    if (compareSlugs.includes(slug)) {
      const next = compareSlugs.filter((item) => item !== slug);
      setCompareSlugs(next);
      if (next.length === 0) setCompareOpen(false);
      return;
    }
    if (compareSlugs.length >= 3) {
      showToast(
        lang === 'ta'
          ? 'அதிகபட்சம் 3 திட்டங்களை மட்டுமே ஒப்பிட முடியும்.'
          : 'You can compare up to 3 schemes at a time.',
        'info',
      );
      return;
    }
    setCompareSlugs([...compareSlugs, slug]);
  }

  async function handleCopySummary() {
    if (!effectiveCheckedProfile || !evaluations) return;
    const text = formatEligibilityReport(effectiveCheckedProfile, evaluations, lang);
    const ok = await copyTextToClipboard(text);
    showToast(
      ok
        ? lang === 'ta'
          ? 'தகுதிச் சுருக்கம் நகலெடுக்கப்பட்டது.'
          : 'Eligibility summary copied to clipboard.'
        : lang === 'ta'
          ? 'நகலெடுக்க முடியவில்லை.'
          : 'Could not copy summary.',
      ok ? 'success' : 'error',
    );
  }

  return (
    <div className={compareSchemes.length > 0 ? 'pb-20 print:pb-0' : ''}>
      {/* Editorial 2-column Hero band with subtle kolam-dot architectural wash */}
      <div className="civic-hero-band border-b border-slate-900/10 dark:border-white/10 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
              <p className="text-xs font-medium text-teal-900 dark:text-teal-300">
                <span>{pick(UI_COPY.tamilNadu, lang)}</span>
                <span aria-hidden="true"> · </span>
                <span>{pick(UI_COPY.central, lang)}</span>
                <span aria-hidden="true"> · </span>
                <span className="text-slate-700 dark:text-slate-300 font-normal">
                  {isFromFirestore
                    ? pick(UI_COPY.liveCatalog, lang)
                    : pick(UI_COPY.referenceCatalog, lang)}
                </span>
              </p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.9rem] font-semibold tracking-tight text-slate-900 dark:text-white leading-[1.1] [text-wrap:balance]">
                {pick(UI_COPY.heroTitle, lang)}
              </h1>
              <p className="text-base text-slate-700 dark:text-slate-200 leading-relaxed max-w-xl">
                {pick(UI_COPY.heroLead, lang)}
              </p>
              <div className="pt-1 flex flex-wrap items-center gap-5">
                <a
                  href="#eligibility-form"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 transition-colors whitespace-nowrap"
                >
                  <span>{pick(UI_COPY.checkBtn, lang)}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <Link
                  to="/studio"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-teal-700 dark:hover:text-teal-300 transition-colors whitespace-nowrap"
                >
                  <Layers className="w-4 h-4" />
                  <span>{lang === 'ta' ? 'சுவரொட்டி வடிவமைப்புகள்' : 'Browse poster designs'}</span>
                </Link>
              </div>
            </div>

            <figure className="lg:col-span-5 relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 min-h-[250px] sm:min-h-[300px]">
              <ResilientPhoto
                src={HERO_PHOTO}
                alt="Sunlit Tamil Nadu civic courtyard with arched limestone colonnade and teal shutters"
                className="w-full h-full object-cover lg:h-full"
                fallbackCategory="Education"
                fallbackLevel="state"
              />
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent"
              />
              <figcaption className="absolute inset-x-0 bottom-0 px-4 py-3 text-xs text-slate-100 flex items-center justify-between gap-3">
                <span className="font-medium truncate">
                  {lang === 'ta'
                    ? 'தமிழ்நாடு மற்றும் மத்திய நலத்திட்ட வழிகாட்டி'
                    : 'Tamil Nadu & Central Public Welfare Guide'}
                </span>
                <span className="font-mono text-[11px] text-teal-200 tabular-nums shrink-0">
                  {schemes.length} {lang === 'ta' ? 'திட்டங்கள்' : 'schemes'}
                </span>
              </figcaption>
            </figure>
          </section>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-8">
        {/* Full-width 4-column hairline-divided summary strip */}
        <section
          aria-label="Eligibility summary"
          className="grid grid-cols-2 lg:grid-cols-4 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900"
        >
          <div className="px-5 py-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">{pick(UI_COPY.statTotal, lang)}</p>
            <p className="font-display text-3xl font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">
              {schemesLoading ? '—' : schemes.length}
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">{pick(UI_COPY.statEligible, lang)}</p>
            <p
              className={`font-display text-3xl font-semibold tabular-nums mt-0.5 ${
                eligibleCount !== null
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-slate-400 dark:text-slate-600'
              }`}
            >
              {eligibleCount !== null ? eligibleCount : '—'}
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {pick(UI_COPY.statNotEligible, lang)}
            </p>
            <p
              className={`font-display text-3xl font-semibold tabular-nums mt-0.5 ${
                notEligibleCount !== null
                  ? 'text-rose-700 dark:text-rose-400'
                  : 'text-slate-400 dark:text-slate-600'
              }`}
            >
              {notEligibleCount !== null ? notEligibleCount : '—'}
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">{pick(UI_COPY.statSaved, lang)}</p>
            <p className="font-display text-3xl font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">
              {user ? bookmarkIds.size : '—'}
            </p>
          </div>
        </section>

        {/* 3-column photographic quick-start profile showcase */}
        <section aria-label={pick(UI_COPY.quickPresets, lang)} className="space-y-3 print:hidden">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              {lang === 'ta' ? 'மாதிரி சுயவிவரத்துடன் உடனே சோதிக்கவும்' : 'Start with a sample citizen profile'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
              {lang === 'ta'
                ? 'கிளிக் செய்தால் தகுதி உடனே கணக்கிடப்படும்'
                : 'Select any card to check matching schemes immediately'}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.profile, true)}
                className="group text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors"
              >
                <div className="aspect-[16/9] overflow-hidden bg-slate-100 dark:bg-slate-950">
                  <ResilientPhoto
                    src={preset.photo}
                    alt={preset.alt}
                    loading="lazy"
                    fallbackCategory={preset.fallbackCategory}
                    fallbackLevel={preset.fallbackLevel}
                    className="w-full h-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <div className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate group-hover:text-teal-700 dark:group-hover:text-teal-300 transition-colors">
                      {lang === 'ta' ? preset.labelTa : preset.labelEn}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5 tabular-nums">
                      {lang === 'ta' ? preset.metaTa : preset.metaEn}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-teal-700 dark:group-hover:text-teal-300 transition-transform duration-200 group-hover:translate-x-0.5 shrink-0" />
                </div>
              </button>
            ))}
          </div>
        </section>

        <div className="print:hidden">
          <CivicDivider />
        </div>

        {/* Main 2-column workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start print:block">
          {/* Left: Eligibility Form */}
          <section
            id="eligibility-form"
            className="lg:col-span-4 lg:sticky lg:top-20 scroll-mt-24 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden print:hidden"
          >
            <div
              aria-hidden="true"
              className="h-1 w-full bg-gradient-to-r from-teal-700 via-teal-600 to-teal-500 dark:from-teal-500 dark:to-teal-400"
            />
            <div className="p-6 space-y-6">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  {pick(UI_COPY.formHeading, lang)}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {pick(UI_COPY.formSub, lang)}
                </p>
              </div>

              <form onSubmit={handleCheck} noValidate className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
                  <div>
                    <label
                      htmlFor="sf-age"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      {pick(UI_COPY.age, lang)}
                    </label>
                    <input
                      id="sf-age"
                      type="number"
                      inputMode="numeric"
                      value={ageRaw}
                      onChange={(e) => {
                        setAgeRaw(e.target.value);
                        if (errors.age) setErrors((prev) => ({ ...prev, age: undefined }));
                      }}
                      placeholder="20"
                      aria-invalid={Boolean(errors.age)}
                      aria-describedby={errors.age ? 'sf-age-err' : undefined}
                      className={`w-full px-3 py-2 text-sm tabular-nums rounded-lg border bg-white dark:bg-slate-950 text-slate-900 dark:text-white ${
                        errors.age
                          ? 'border-rose-500 dark:border-rose-500'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                    />
                    {errors.age && (
                      <p id="sf-age-err" className="text-xs text-rose-700 dark:text-rose-400 mt-1">
                        {errors.age}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="sf-income"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      {pick(UI_COPY.income, lang)}
                    </label>
                    <input
                      id="sf-income"
                      type="number"
                      inputMode="numeric"
                      value={incomeRaw}
                      onChange={(e) => {
                        setIncomeRaw(e.target.value);
                        if (errors.income) setErrors((prev) => ({ ...prev, income: undefined }));
                      }}
                      placeholder="150000"
                      aria-invalid={Boolean(errors.income)}
                      aria-describedby={errors.income ? 'sf-income-err' : undefined}
                      className={`w-full px-3 py-2 text-sm tabular-nums rounded-lg border bg-white dark:bg-slate-950 text-slate-900 dark:text-white ${
                        errors.income
                          ? 'border-rose-500 dark:border-rose-500'
                          : 'border-slate-300 dark:border-slate-700'
                      }`}
                    />
                    {errors.income && (
                      <p id="sf-income-err" className="text-xs text-rose-700 dark:text-rose-400 mt-1">
                        {errors.income}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="sf-gender"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      {pick(UI_COPY.gender, lang)}
                    </label>
                    <select
                      id="sf-gender"
                      value={gender}
                      onChange={(e) => setGender(e.target.value as Gender)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    >
                      {ALL_GENDERS.map((g) => (
                        <option key={g} value={g}>
                          {pick(GENDER_LABELS[g], lang)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="sf-community"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      {pick(UI_COPY.category, lang)}
                    </label>
                    <select
                      id="sf-community"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as Community)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    >
                      {ALL_COMMUNITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="sf-occupation"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    {pick(UI_COPY.occupation, lang)}
                  </label>
                  <select
                    id="sf-occupation"
                    value={occupation}
                    onChange={(e) => setOccupation(e.target.value as Occupation)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                  >
                    {ALL_OCCUPATIONS.map((o) => (
                      <option key={o} value={o}>
                        {pick(OCCUPATION_LABELS[o], lang)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {pick(UI_COPY.state, lang)}
                  </span>
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setStateOpt('Tamil Nadu')}
                      className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        stateOpt === 'Tamil Nadu'
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {pick(UI_COPY.stateTn, lang)}
                    </button>
                    <button
                      type="button"
                      onClick={() => setStateOpt('Other')}
                      className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        stateOpt === 'Other'
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {pick(UI_COPY.stateOther, lang)}
                    </button>
                  </div>
                </div>

                {/* Documents checklist */}
                <fieldset className="pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between mb-2">
                    <legend className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      {pick(UI_COPY.docsOwned, lang)}
                    </legend>
                    <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {documents.length}/{ALL_DOCUMENTS.length}
                    </span>
                  </div>
                  <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                    {ALL_DOCUMENTS.map((docId) => (
                      <label
                        key={docId}
                        className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 py-0.5 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={ownedDocsSet.has(docId)}
                          onChange={() => toggleDocument(docId)}
                          className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-teal-700 focus:ring-teal-600 accent-teal-700"
                        />
                        <span>{pick(DOCUMENT_LABELS[docId], lang)}</span>
                      </label>
                    ))}
                  </div>
                  <Link
                    to="/toolkit?tab=docs"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 dark:text-teal-400 hover:underline mt-2"
                  >
                    <span>
                      {lang === 'ta' ? 'ஆவணம் இல்லையா? வழிகாட்டி' : 'Need a missing document?'}
                    </span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </fieldset>

                <div className="pt-2 flex flex-col gap-2">
                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 transition-colors"
                  >
                    {pick(UI_COPY.checkBtn, lang)}
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleReset}
                      className="flex-1 py-2 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    >
                      {pick(UI_COPY.resetBtn, lang)}
                    </button>
                    <button
                      type="button"
                      disabled={savingProfile}
                      onClick={() => void handleSaveProfile()}
                      className="flex-1 py-2 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-60 whitespace-nowrap"
                    >
                      {savingProfile ? pick(UI_COPY.saving, lang) : pick(UI_COPY.saveProfileBtn, lang)}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </section>

          {/* Right: Results / Scheme Catalog */}
          <section id="scheme-results" className="lg:col-span-8 scroll-mt-24 space-y-5 print:col-span-12">
            <div className="hidden print:block pb-3 border-b border-slate-300 space-y-0.5">
              <h2 className="font-display text-xl font-semibold text-slate-900">
                {lang === 'ta' ? 'திட்ட தேடல் — தகுதி அறிக்கை' : 'Scheme Finder — Eligibility Report'}
              </h2>
              <p className="text-xs text-slate-600 tabular-nums">
                {new Date().toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-IN', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })}
              </p>
            </div>

            {/* Active profile banner when checked */}
            {effectiveCheckedProfile && (
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300 pb-3 border-b border-slate-200 dark:border-slate-800">
                <p className="tabular-nums">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {effectiveCheckedProfile.age} {pick(UI_COPY.years, lang)}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span>{formatInr(effectiveCheckedProfile.income)}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{pick(GENDER_LABELS[effectiveCheckedProfile.gender], lang)}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{pick(OCCUPATION_LABELS[effectiveCheckedProfile.occupation], lang)}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{effectiveCheckedProfile.category}</span>
                  <span aria-hidden="true"> · </span>
                  <span>
                    {effectiveCheckedProfile.state === 'Tamil Nadu'
                      ? pick(UI_COPY.stateTn, lang)
                      : pick(UI_COPY.stateOther, lang)}
                  </span>
                </p>
                <div className="flex flex-wrap items-center gap-3 print:hidden">
                  <button
                    type="button"
                    onClick={() => void handleCopySummary()}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:text-teal-700 dark:hover:text-teal-400 whitespace-nowrap"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{lang === 'ta' ? 'சுருக்கத்தை நகலெடு' : 'Copy summary'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:text-teal-700 dark:hover:text-teal-400 whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>{lang === 'ta' ? 'அச்சிடு' : 'Print report'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCheckedProfile(null);
                      setNearMissOnly(false);
                    }}
                    className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap"
                  >
                    {lang === 'ta' ? 'அனைத்து திட்டங்களையும் காண்க' : 'Browse full catalog'}
                  </button>
                </div>
              </div>
            )}

            {/* Eligibility segmented tabs + search + level + sort + view switcher */}
            <div className="space-y-3.5 print:hidden">
              {evaluations && (
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div
                    role="tablist"
                    aria-label="Eligibility filter"
                    className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                  >
                    {(
                      [
                        {
                          id: 'eligible' as ResultTab,
                          label: `${pick(UI_COPY.statEligible, lang)} (${eligibleCount ?? 0})`,
                        },
                        {
                          id: 'not_eligible' as ResultTab,
                          label: `${pick(UI_COPY.statNotEligible, lang)} (${notEligibleCount ?? 0})`,
                        },
                        {
                          id: 'all' as ResultTab,
                          label: `${pick(UI_COPY.all, lang)} (${evaluations.length})`,
                        },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        role="tab"
                        type="button"
                        aria-selected={activeTab === tab.id}
                        onClick={() => {
                          setActiveTab(tab.id);
                          setNearMissOnly(false);
                        }}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap tabular-nums ${
                          activeTab === tab.id
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {activeTab === 'not_eligible' && nearMissCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setNearMissOnly((v) => !v)}
                      aria-pressed={nearMissOnly}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap tabular-nums ${
                        nearMissOnly
                          ? 'border-amber-600 bg-amber-50 text-amber-900 dark:border-amber-400 dark:bg-amber-950/40 dark:text-amber-200'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-amber-500/60'
                      }`}
                    >
                      {lang === 'ta'
                        ? `1 விதி மட்டும் குறைவு (${nearMissCount})`
                        : `Almost eligible only (${nearMissCount})`}
                    </button>
                  )}
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={queryText}
                    onChange={(e) => setQueryText(e.target.value)}
                    placeholder={pick(UI_COPY.searchPlaceholder, lang)}
                    className="w-full pl-9 pr-9 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400"
                  />
                  {!queryText && (
                    <kbd
                      aria-hidden="true"
                      className="hidden sm:inline-flex items-center justify-center absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 text-[11px] font-mono text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-700 rounded pointer-events-none"
                    >
                      /
                    </kbd>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    {(
                      [
                        { id: 'all', label: pick(UI_COPY.all, lang) },
                        { id: 'state', label: pick(UI_COPY.tamilNadu, lang) },
                        { id: 'central', label: pick(UI_COPY.central, lang) },
                      ] as const
                    ).map((lvl) => (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => setLevelFilter(lvl.id)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          levelFilter === lvl.id
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {lvl.label}
                      </button>
                    ))}
                  </div>

                  <select
                    aria-label={lang === 'ta' ? 'திட்டங்களை வரிசைப்படுத்து' : 'Sort schemes'}
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortBy)}
                    className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                  >
                    <option value="default">{lang === 'ta' ? 'சிறந்த பொருத்தம்' : 'Best match'}</option>
                    <option value="missing_docs">
                      {lang === 'ta' ? 'குறைந்த விடுபட்ட ஆவணங்கள்' : 'Fewest missing docs'}
                    </option>
                    <option value="max_income">
                      {lang === 'ta' ? 'அதிக வருமான வரம்பு' : 'Highest income cap'}
                    </option>
                    <option value="fewest_docs">
                      {lang === 'ta' ? 'குறைந்த ஆவணங்கள்' : 'Fewest documents'}
                    </option>
                    <option value="name">{lang === 'ta' ? 'பெயர் (A–Z)' : 'Name A–Z'}</option>
                  </select>

                  <div
                    role="group"
                    aria-label="Layout view"
                    className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                  >
                    <button
                      type="button"
                      onClick={() => setViewMode('grid')}
                      aria-label="Card grid view"
                      aria-pressed={viewMode === 'grid'}
                      className={`p-1.5 rounded-md transition-colors ${
                        viewMode === 'grid'
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('list')}
                      aria-label="Compact list view"
                      aria-pressed={viewMode === 'list'}
                      className={`p-1.5 rounded-md transition-colors ${
                        viewMode === 'list'
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <List className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Interactive category filter buttons with square color swatch */}
              <div
                role="group"
                aria-label="Filter by category"
                className="flex items-center gap-1.5 overflow-x-auto pb-1"
              >
                <button
                  type="button"
                  onClick={() => setCategoryFilter('all')}
                  aria-pressed={categoryFilter === 'all'}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    categoryFilter === 'all'
                      ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  {pick(UI_COPY.all, lang)}
                </button>
                {ALL_CATEGORIES.map((cat) => {
                  const active = categoryFilter === cat;
                  const count = categoryCounts[cat];
                  const theme = CATEGORY_THEMES[cat];
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(active ? 'all' : cat)}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`w-2 h-2 rounded-[2px] shrink-0 ${
                          active ? 'bg-teal-400 dark:bg-teal-700' : theme.swatchClass
                        }`}
                      />
                      <span>{pick(CATEGORY_LABELS[cat], lang)}</span>
                      <span className={active ? 'opacity-75' : 'text-slate-400 dark:text-slate-500'}>
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scheme display: Loading / Empty / Grid or List */}
            {schemesLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden animate-pulse"
                  >
                    <div className="h-32 bg-slate-100 dark:bg-slate-800/80" />
                    <div className="p-5 space-y-3">
                      <div className="h-3 w-36 bg-slate-200 dark:bg-slate-800 rounded" />
                      <div className="h-5 w-60 bg-slate-200 dark:bg-slate-800 rounded" />
                      <div className="h-4 w-full bg-slate-100 dark:bg-slate-800/70 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : visibleItems.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {pick(UI_COPY.noResults, lang)}
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  {pick(UI_COPY.clearFilters, lang)}
                </button>
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {visibleItems.map((item) => {
                  const isEval = 'eligible' in item;
                  const scheme = item.scheme;
                  const evaluation = isEval ? item : null;
                  const title = lang === 'ta' ? scheme.nameTa : scheme.nameEn;
                  const summary = lang === 'ta' ? scheme.summaryTa : scheme.summaryEn;
                  const benefit = lang === 'ta' ? scheme.benefitTa : scheme.benefitEn;
                  const levelLabel =
                    scheme.level === 'state'
                      ? pick(UI_COPY.tamilNadu, lang)
                      : pick(UI_COPY.central, lang);
                  const catLabel = pick(CATEGORY_LABELS[scheme.category], lang);
                  const catTheme = CATEGORY_THEMES[scheme.category];
                  const isSaved = bookmarkIds.has(scheme.slug);
                  const isCompared = compareSlugs.includes(scheme.slug);
                  const isNearMiss = Boolean(evaluation && !evaluation.eligible && evaluation.reasons.length === 1);
                  const safeUrl = isSafeHttpsUrl(scheme.officialUrl) ? scheme.officialUrl : null;

                  return (
                    <article
                      key={scheme.slug}
                      className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col hover:border-slate-300 dark:hover:border-slate-700 transition-colors break-inside-avoid"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedSchemeSlug(scheme.slug)}
                        aria-label={`${pick(UI_COPY.viewDetails, lang)}: ${title}`}
                        className="block w-full text-left focus-visible:outline-offset-[-2px] print:hidden"
                      >
                        <SchemeArtwork
                          category={scheme.category}
                          level={scheme.level}
                          variant="banner"
                          className="h-32"
                        />
                      </button>

                      <div className="p-5 flex-1 flex flex-col gap-3.5">
                        {/* Quiet unboxed metadata kicker */}
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <span>{levelLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span className={`font-medium ${catTheme.accentText}`}>{catLabel}</span>
                          {evaluation && (
                            <>
                              <span aria-hidden="true">·</span>
                              {evaluation.eligible ? (
                                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                                  <Check className="w-3.5 h-3.5" />
                                  {pick(UI_COPY.statEligible, lang)}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 font-semibold text-rose-700 dark:text-rose-400">
                                  <X className="w-3.5 h-3.5" />
                                  {pick(UI_COPY.statNotEligible, lang)}
                                </span>
                              )}
                              {isNearMiss && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-medium text-amber-700 dark:text-amber-400">
                                    {lang === 'ta' ? '1 விதி மட்டும் குறைவு' : 'Almost eligible · 1 rule away'}
                                  </span>
                                </>
                              )}
                            </>
                          )}
                        </div>

                        <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white leading-snug">
                          <button
                            type="button"
                            onClick={() => setSelectedSchemeSlug(scheme.slug)}
                            className="text-left hover:text-teal-700 dark:hover:text-teal-300 transition-colors"
                          >
                            {title}
                          </button>
                        </h3>

                        {/* Hairline-separated benefit line (no nested bordered box) */}
                        <div className={`px-3 py-2 rounded-md ${catTheme.bannerBg}`}>
                          <p className={`text-sm font-semibold tabular-nums ${catTheme.accentText}`}>
                            {benefit}
                          </p>
                        </div>

                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                          {summary}
                        </p>

                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {pick(UI_COPY.ageRange, lang)}: {scheme.minAge}–{scheme.maxAge}
                          <span aria-hidden="true"> · </span>
                          {pick(UI_COPY.maxIncome, lang)}: {formatInr(scheme.maxIncome)}
                        </p>

                        {/* Eligible: interactive Have / Missing checklist + hairline readiness bar */}
                        {evaluation?.eligible && (
                          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-medium text-slate-700 dark:text-slate-200">
                                {pick(UI_COPY.docChecklist, lang)}
                              </span>
                              <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                                {evaluation.haveDocs.length}/{scheme.requiredDocs.length}
                              </span>
                            </div>
                            <ReadinessBar
                              ready={evaluation.haveDocs.length}
                              total={scheme.requiredDocs.length}
                            />
                            <div className="space-y-1 pt-0.5">
                              {scheme.requiredDocs.map((docId) => {
                                const has = ownedDocsSet.has(docId);
                                return (
                                  <label
                                    key={docId}
                                    className="flex items-center justify-between gap-2 py-0.5 text-xs cursor-pointer"
                                  >
                                    <span className="flex items-center gap-2 text-slate-700 dark:text-slate-200 min-w-0">
                                      <input
                                        type="checkbox"
                                        checked={has}
                                        onChange={() => toggleDocument(docId)}
                                        className="h-3.5 w-3.5 rounded border-slate-300 dark:border-slate-600 accent-teal-700 shrink-0"
                                      />
                                      <span className="truncate">{pick(DOCUMENT_LABELS[docId], lang)}</span>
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
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Not eligible: exact exclusion reasons */}
                        {evaluation && !evaluation.eligible && (
                          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
                            <p className="text-xs font-medium text-rose-700 dark:text-rose-400">
                              {pick(UI_COPY.whyNotEligible, lang)}
                            </p>
                            <ul className="space-y-0.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                              {evaluation.reasons.map((r) => (
                                <li key={r.code}>{lang === 'ta' ? r.ta : r.en}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Footer actions */}
                        <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium print:hidden">
                          <button
                            type="button"
                            onClick={() => setSelectedSchemeSlug(scheme.slug)}
                            className="text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap"
                          >
                            {pick(UI_COPY.viewDetails, lang)}
                          </button>
                          <button
                            type="button"
                            onClick={() => void toggleBookmark(scheme)}
                            className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200 hover:text-teal-700 dark:hover:text-teal-400 whitespace-nowrap"
                          >
                            <Bookmark
                              className={`w-3.5 h-3.5 ${isSaved ? 'fill-current text-teal-700 dark:text-teal-400' : ''}`}
                            />
                            <span>{isSaved ? pick(UI_COPY.saved, lang) : pick(UI_COPY.save, lang)}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleCompare(scheme.slug)}
                            aria-pressed={isCompared}
                            className={`inline-flex items-center gap-1 whitespace-nowrap ${
                              isCompared
                                ? 'text-teal-700 dark:text-teal-300 font-semibold'
                                : 'text-slate-700 dark:text-slate-200 hover:text-teal-700 dark:hover:text-teal-400'
                            }`}
                          >
                            <GitCompareArrows className="w-3.5 h-3.5" />
                            <span>
                              {isCompared
                                ? lang === 'ta'
                                  ? 'ஒப்பீட்டில்'
                                  : 'Comparing'
                                : lang === 'ta'
                                  ? 'ஒப்பிடு'
                                  : 'Compare'}
                            </span>
                          </button>
                          <Link
                            to={`/studio?scheme=${encodeURIComponent(scheme.slug)}`}
                            className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200 hover:text-teal-700 dark:hover:text-teal-400 whitespace-nowrap"
                          >
                            <Layers className="w-3.5 h-3.5" />
                            <span>{lang === 'ta' ? 'சுவரொட்டி' : 'Poster'}</span>
                          </Link>
                          {safeUrl && (
                            <a
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`${pick(UI_COPY.officialPortal, lang)} — ${title}`}
                              className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white whitespace-nowrap ml-auto"
                            >
                              <span>{lang === 'ta' ? 'தளம்' : 'Portal'}</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              /* Compact List View with illustrated square category thumb */
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
                {visibleItems.map((item) => {
                  const isEval = 'eligible' in item;
                  const scheme = item.scheme;
                  const evaluation = isEval ? item : null;
                  const title = lang === 'ta' ? scheme.nameTa : scheme.nameEn;
                  const summary = lang === 'ta' ? scheme.summaryTa : scheme.summaryEn;
                  const benefit = lang === 'ta' ? scheme.benefitTa : scheme.benefitEn;
                  const levelLabel =
                    scheme.level === 'state'
                      ? pick(UI_COPY.tamilNadu, lang)
                      : pick(UI_COPY.central, lang);
                  const catLabel = pick(CATEGORY_LABELS[scheme.category], lang);
                  const catTheme = CATEGORY_THEMES[scheme.category];
                  const isSaved = bookmarkIds.has(scheme.slug);
                  const isCompared = compareSlugs.includes(scheme.slug);
                  const isNearMiss = Boolean(evaluation && !evaluation.eligible && evaluation.reasons.length === 1);
                  const safeUrl = isSafeHttpsUrl(scheme.officialUrl) ? scheme.officialUrl : null;

                  return (
                    <article key={scheme.slug} className="p-5 sm:p-6 flex items-start gap-5 break-inside-avoid">
                      <button
                        type="button"
                        onClick={() => setSelectedSchemeSlug(scheme.slug)}
                        aria-label={`${pick(UI_COPY.viewDetails, lang)}: ${title}`}
                        className="hidden sm:block shrink-0 mt-0.5 print:hidden"
                      >
                        <SchemeArtwork
                          category={scheme.category}
                          level={scheme.level}
                          variant="thumb"
                          className="w-20 h-20 rounded-lg"
                        />
                      </button>

                      <div className="flex-1 min-w-0 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span>{levelLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span className={`font-medium ${catTheme.accentText}`}>{catLabel}</span>
                            {evaluation && (
                              <>
                                <span aria-hidden="true">·</span>
                                {evaluation.eligible ? (
                                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                                    <Check className="w-3.5 h-3.5" />
                                    {pick(UI_COPY.statEligible, lang)}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 font-semibold text-rose-700 dark:text-rose-400">
                                    <X className="w-3.5 h-3.5" />
                                    {pick(UI_COPY.statNotEligible, lang)}
                                  </span>
                                )}
                                {isNearMiss && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-medium text-amber-700 dark:text-amber-400">
                                      {lang === 'ta' ? '1 விதி மட்டும் குறைவு' : 'Almost eligible · 1 rule away'}
                                    </span>
                                  </>
                                )}
                              </>
                            )}
                          </div>
                          <span className="tabular-nums text-slate-500 dark:text-slate-400">
                            {pick(UI_COPY.ageRange, lang)}: {scheme.minAge}–{scheme.maxAge}
                            <span aria-hidden="true"> · </span>
                            {formatInr(scheme.maxIncome)}
                          </span>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-4">
                          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white leading-snug">
                            <button
                              type="button"
                              onClick={() => setSelectedSchemeSlug(scheme.slug)}
                              className="text-left hover:text-teal-700 dark:hover:text-teal-300 transition-colors"
                            >
                              {title}
                            </button>
                          </h3>
                          <p className={`text-sm font-semibold shrink-0 tabular-nums ${catTheme.accentText}`}>
                            {benefit}
                          </p>
                        </div>

                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-prose">
                          {summary}
                        </p>

                        {evaluation?.eligible && (
                          <div className="pt-1.5 space-y-2">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-medium text-slate-700 dark:text-slate-200">
                                {pick(UI_COPY.docChecklist, lang)}
                              </span>
                              <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                                {UI_COPY.docsReady(
                                  evaluation.haveDocs.length,
                                  scheme.requiredDocs.length,
                                  lang,
                                )}
                              </span>
                            </div>
                            <ReadinessBar
                              ready={evaluation.haveDocs.length}
                              total={scheme.requiredDocs.length}
                            />
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1">
                              {scheme.requiredDocs.map((docId) => {
                                const has = ownedDocsSet.has(docId);
                                return (
                                  <label
                                    key={docId}
                                    className="flex items-center justify-between gap-2 py-1 text-xs cursor-pointer border-b border-slate-100 dark:border-slate-800/70"
                                  >
                                    <span className="flex items-center gap-2 text-slate-700 dark:text-slate-200 min-w-0">
                                      <input
                                        type="checkbox"
                                        checked={has}
                                        onChange={() => toggleDocument(docId)}
                                        className="h-3.5 w-3.5 rounded border-slate-300 dark:border-slate-600 accent-teal-700 shrink-0"
                                      />
                                      <span className="truncate">{pick(DOCUMENT_LABELS[docId], lang)}</span>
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
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {evaluation && !evaluation.eligible && (
                          <div className="pt-1.5 space-y-1">
                            <p className="text-xs font-medium text-rose-700 dark:text-rose-400">
                              {pick(UI_COPY.whyNotEligible, lang)}
                            </p>
                            <ul className="space-y-0.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                              {evaluation.reasons.map((r) => (
                                <li key={r.code}>{lang === 'ta' ? r.ta : r.en}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div className="pt-1.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium print:hidden">
                          <button
                            type="button"
                            onClick={() => setSelectedSchemeSlug(scheme.slug)}
                            className="text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap"
                          >
                            {pick(UI_COPY.viewDetails, lang)}
                          </button>
                          <button
                            type="button"
                            onClick={() => void toggleBookmark(scheme)}
                            className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200 hover:text-teal-700 dark:hover:text-teal-400 whitespace-nowrap"
                          >
                            <Bookmark
                              className={`w-3.5 h-3.5 ${isSaved ? 'fill-current text-teal-700 dark:text-teal-400' : ''}`}
                            />
                            <span>{isSaved ? pick(UI_COPY.saved, lang) : pick(UI_COPY.save, lang)}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleCompare(scheme.slug)}
                            aria-pressed={isCompared}
                            className={`inline-flex items-center gap-1 whitespace-nowrap ${
                              isCompared
                                ? 'text-teal-700 dark:text-teal-300 font-semibold'
                                : 'text-slate-700 dark:text-slate-200 hover:text-teal-700 dark:hover:text-teal-400'
                            }`}
                          >
                            <GitCompareArrows className="w-3.5 h-3.5" />
                            <span>
                              {isCompared
                                ? lang === 'ta'
                                  ? 'ஒப்பீட்டில்'
                                  : 'Comparing'
                                : lang === 'ta'
                                  ? 'ஒப்பிடு'
                                  : 'Compare'}
                            </span>
                          </button>
                          <Link
                            to={`/studio?scheme=${encodeURIComponent(scheme.slug)}`}
                            className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200 hover:text-teal-700 dark:hover:text-teal-400 whitespace-nowrap"
                          >
                            <Layers className="w-3.5 h-3.5" />
                            <span>{pick(UI_COPY.createPoster, lang)}</span>
                          </Link>
                          {safeUrl && (
                            <a
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white whitespace-nowrap ml-auto"
                            >
                              <span>{pick(UI_COPY.officialPortal, lang)}</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      {compareSchemes.length > 0 && (
        <div className="fixed bottom-4 inset-x-4 z-30 flex justify-center pointer-events-none print:hidden">
          <div className="pointer-events-auto w-full max-w-4xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border border-slate-800 dark:border-slate-300 rounded-xl shadow-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="text-xs font-semibold tabular-nums whitespace-nowrap">
                {compareSchemes.length}/3 {lang === 'ta' ? 'ஒப்பீடு' : 'to compare'}
              </span>
              {compareSchemes.map((s) => (
                <span
                  key={s.slug}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-800 dark:bg-white border border-slate-700 dark:border-slate-300 text-xs max-w-[180px]"
                >
                  <span className="truncate">{lang === 'ta' ? s.nameTa : s.nameEn}</span>
                  <button
                    type="button"
                    onClick={() => toggleCompare(s.slug)}
                    aria-label={`Remove ${s.nameEn}`}
                    className="text-slate-400 hover:text-white dark:text-slate-500 dark:hover:text-slate-900 shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setCompareSlugs([]);
                  setCompareOpen(false);
                }}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-300 dark:text-slate-600 hover:text-white dark:hover:text-slate-900 whitespace-nowrap"
              >
                {lang === 'ta' ? 'அழி' : 'Clear'}
              </button>
              <button
                type="button"
                disabled={compareSchemes.length < 2}
                onClick={() => setCompareOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-teal-600 text-white hover:bg-teal-500 dark:bg-teal-700 dark:hover:bg-teal-600 disabled:opacity-50 whitespace-nowrap tabular-nums"
              >
                <GitCompareArrows className="w-3.5 h-3.5" />
                <span>
                  {lang === 'ta'
                    ? `ஒப்பிடு (${compareSchemes.length})`
                    : `Compare (${compareSchemes.length})`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      <SchemeCompareModal
        open={compareOpen}
        schemes={compareSchemes}
        evaluations={evaluations}
        ownedDocs={ownedDocsSet}
        lang={lang}
        onRemove={(slug) => toggleCompare(slug)}
        onSelectDetails={(slug) => setSelectedSchemeSlug(slug)}
        onClose={() => setCompareOpen(false)}
      />

      <SchemeDetailDrawer
        scheme={selectedScheme}
        evaluation={selectedEvaluation}
        ownedDocs={ownedDocsSet}
        onToggleDoc={toggleDocument}
        isBookmarked={selectedScheme ? bookmarkIds.has(selectedScheme.slug) : false}
        onToggleBookmark={(s) => void toggleBookmark(s)}
        isCompared={selectedScheme ? compareSlugs.includes(selectedScheme.slug) : false}
        onToggleCompare={toggleCompare}
        onClose={() => setSelectedSchemeSlug(null)}
        lang={lang}
      />
    </div>
  );
}
