import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  addAdminRecord,
  deleteScheme,
  fetchAdmins,
  fetchAllSchemesAdmin,
  removeAdminRecord,
  saveScheme,
  seedMissingDefaultSchemes,
} from '../lib/store';
import { DEFAULT_SCHEMES } from '../data/defaultSchemes';
import { formatFirestoreUserMessage } from '../lib/firebase';
import {
  ALL_CATEGORIES,
  ALL_COMMUNITIES,
  ALL_DOCUMENTS,
  ALL_GENDERS,
  ALL_OCCUPATIONS,
  formatInr,
  ID_PATTERN,
  LIMITS,
  sanitizeSlug,
  validateSchemePayload,
} from '../lib/validation';
import {
  CATEGORY_LABELS,
  DOCUMENT_LABELS,
  GENDER_LABELS,
  OCCUPATION_LABELS,
  pick,
  UI_COPY,
} from '../i18n/translations';
import type {
  AdminRecord,
  Community,
  DocumentId,
  Gender,
  Occupation,
  Scheme,
  SchemeCategory,
  SchemeLevel,
  StateRequirement,
} from '../types';

function createEmptyScheme(): Scheme {
  return {
    slug: '',
    nameEn: '',
    nameTa: '',
    summaryEn: '',
    summaryTa: '',
    benefitEn: '',
    benefitTa: '',
    level: 'state',
    category: 'Education',
    departmentEn: '',
    departmentTa: '',
    minAge: 18,
    maxAge: 60,
    maxIncome: 250000,
    genders: [],
    occupations: [],
    communities: [],
    stateRequirement: 'Tamil Nadu',
    requiredDocs: ['aadhaar'],
    stepsEn: [''],
    stepsTa: [''],
    officialUrl: 'https://',
    helpline: '',
    published: true,
  };
}

export function AdminPage() {
  const { lang, user, authReady, isAdmin, adminChecked, refreshSchemes, showToast } = useApp();

  const [tab, setTab] = useState<'schemes' | 'admins'>('schemes');
  const [rows, setRows] = useState<Scheme[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState<'all' | SchemeLevel>('all');
  const [seeding, setSeeding] = useState(false);

  // Add / edit drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [form, setForm] = useState<Scheme>(createEmptyScheme);
  const [stepsEnRaw, setStepsEnRaw] = useState('');
  const [stepsTaRaw, setStepsTaRaw] = useState('');
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<Scheme | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Admin allowlist
  const [admins, setAdmins] = useState<AdminRecord[]>([]);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [addingAdmin, setAddingAdmin] = useState(false);

  const loadAdminData = useCallback(async () => {
    if (!user || !isAdmin) return;
    setLoading(true);
    try {
      const [schemeList, adminList] = await Promise.all([
        fetchAllSchemesAdmin(),
        fetchAdmins(),
      ]);
      setRows(schemeList);
      setAdmins(adminList);
    } catch (error) {
      showToast(formatFirestoreUserMessage(error, lang), 'error');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, lang, showToast, user]);

  useEffect(() => {
    if (authReady && adminChecked && user && isAdmin) {
      void loadAdminData();
    }
  }, [adminChecked, authReady, isAdmin, loadAdminData, user]);

  const missingDefaultsCount = useMemo(() => {
    const existing = new Set(rows.map((r) => r.slug));
    return DEFAULT_SCHEMES.filter((s) => !existing.has(s.slug)).length;
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (levelFilter !== 'all' && r.level !== levelFilter) return false;
      if (!q) return true;
      return (
        r.nameEn.toLowerCase().includes(q) ||
        r.nameTa.toLowerCase().includes(q) ||
        r.slug.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
      );
    });
  }, [levelFilter, rows, search]);

  if (!authReady || !adminChecked) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <p className="text-sm text-slate-500 dark:text-slate-400">Verifying admin session...</p>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return <Navigate to="/admin/login" replace />;
  }

  function openAddDrawer() {
    const empty = createEmptyScheme();
    setForm(empty);
    setStepsEnRaw('');
    setStepsTaRaw('');
    setFormErrors([]);
    setIsEdit(false);
    setDrawerOpen(true);
  }

  function openEditDrawer(scheme: Scheme) {
    setForm({ ...scheme });
    setStepsEnRaw(scheme.stepsEn.join('\n'));
    setStepsTaRaw(scheme.stepsTa.join('\n'));
    setFormErrors([]);
    setIsEdit(true);
    setDrawerOpen(true);
  }

  function toggleArrayValue<T>(list: T[], value: T): T[] {
    return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
  }

  async function handleSaveScheme(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    const candidate: Scheme = {
      ...form,
      slug: isEdit ? form.slug : sanitizeSlug(form.slug || form.nameEn),
      minAge: Number(form.minAge),
      maxAge: Number(form.maxAge),
      maxIncome: Number(form.maxIncome),
      stepsEn: stepsEnRaw
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, LIMITS.maxSteps),
      stepsTa: stepsTaRaw
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, LIMITS.maxSteps),
    };
    const errs = validateSchemePayload(candidate, lang);
    if (!isEdit && rows.some((r) => r.slug === candidate.slug)) {
      errs.push(`A scheme with slug "${candidate.slug}" already exists.`);
    }
    if (errs.length > 0) {
      setFormErrors(errs);
      return;
    }

    setSubmitting(true);
    try {
      await saveScheme(candidate, user.uid, isEdit);
      setDrawerOpen(false);
      showToast(
        isEdit
          ? lang === 'ta'
            ? 'திட்டம் புதுப்பிக்கப்பட்டது.'
            : 'Scheme updated.'
          : lang === 'ta'
            ? 'புதிய திட்டம் சேர்க்கப்பட்டது.'
            : 'Scheme created.',
        'success',
      );
      await Promise.all([loadAdminData(), refreshSchemes()]);
    } catch (error) {
      showToast(formatFirestoreUserMessage(error, lang), 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteScheme(deleteTarget.slug);
      setDeleteTarget(null);
      showToast(lang === 'ta' ? 'திட்டம் நீக்கப்பட்டது.' : 'Scheme deleted.', 'info');
      await Promise.all([loadAdminData(), refreshSchemes()]);
    } catch (error) {
      showToast(formatFirestoreUserMessage(error, lang), 'error');
    } finally {
      setDeleting(false);
    }
  }

  async function handleSeedDefaults() {
    if (!user || missingDefaultsCount === 0) return;
    setSeeding(true);
    try {
      const existing = new Set(rows.map((r) => r.slug));
      const added = await seedMissingDefaultSchemes(user.uid, existing);
      showToast(
        lang === 'ta'
          ? `${added} மாதிரித் திட்டங்கள் Firestore-இல் சேர்க்கப்பட்டன.`
          : `Published ${added} sample schemes to Firestore.`,
        'success',
      );
      await Promise.all([loadAdminData(), refreshSchemes()]);
    } catch (error) {
      showToast(formatFirestoreUserMessage(error, lang), 'error');
    } finally {
      setSeeding(false);
    }
  }

  async function handleAddAdmin(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    const uid = newAdminUid.trim();
    const email = newAdminEmail.trim();
    if (!ID_PATTERN.test(uid) || !email.includes('@')) {
      showToast('Enter a valid Firebase Auth UID and email address.', 'error');
      return;
    }
    setAddingAdmin(true);
    try {
      await addAdminRecord(user.uid, uid, email);
      setNewAdminUid('');
      setNewAdminEmail('');
      showToast('Admin added to allowlist.', 'success');
      await loadAdminData();
    } catch (error) {
      showToast(formatFirestoreUserMessage(error, lang), 'error');
    } finally {
      setAddingAdmin(false);
    }
  }

  const tnCount = rows.filter((r) => r.level === 'state').length;
  const centralCount = rows.filter((r) => r.level === 'central').length;
  const publishedCount = rows.filter((r) => r.published).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {lang === 'ta' ? 'நிர்வாகம் / திட்டப் பதிவேடு' : 'Admin / Scheme registry'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {lang === 'ta' ? 'திட்ட நிர்வாகப் பலகம்' : 'Scheme administration'}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {missingDefaultsCount > 0 && (
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeedDefaults()}
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
            >
              {seeding
                ? 'Loading...'
                : lang === 'ta'
                  ? `${missingDefaultsCount} மாதிரித் திட்டங்களை ஏற்று`
                  : `Publish ${missingDefaultsCount} sample schemes`}
            </button>
          )}
          <button
            type="button"
            onClick={openAddDrawer}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{lang === 'ta' ? 'திட்டம் சேர்' : 'Add scheme'}</span>
          </button>
        </div>
      </section>

      {/* 4-column metric strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border-y border-slate-200 dark:border-slate-800 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900/40">
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {lang === 'ta' ? 'Firestore திட்டங்கள்' : 'In Firestore'}
          </p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
            {rows.length}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">{pick(UI_COPY.tamilNadu, lang)}</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
            {tnCount}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">{pick(UI_COPY.central, lang)}</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
            {centralCount}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {lang === 'ta' ? 'வெளியிடப்பட்டவை' : 'Published'}
          </p>
          <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5">
            {publishedCount}
          </p>
        </div>
      </section>

      {/* Section tabs */}
      <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setTab('schemes')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md ${
            tab === 'schemes'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          {lang === 'ta' ? 'திட்டங்கள்' : 'Schemes'} ({rows.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('admins')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md ${
            tab === 'admins'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          {lang === 'ta' ? 'நிர்வாகிகள்' : 'Admin access'}
        </button>
      </div>

      {tab === 'schemes' ? (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={pick(UI_COPY.searchPlaceholder, lang)}
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </div>
            <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              {(['all', 'state', 'central'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevelFilter(lvl)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                    levelFilter === lvl
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {lvl === 'all'
                    ? pick(UI_COPY.all, lang)
                    : lvl === 'state'
                      ? pick(UI_COPY.tamilNadu, lang)
                      : pick(UI_COPY.central, lang)}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            {loading ? (
              <div className="p-8 text-sm text-slate-500 dark:text-slate-400">
                Loading schemes from Firestore...
              </div>
            ) : rows.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {lang === 'ta'
                    ? 'Firestore-இல் இன்னும் திட்டங்கள் இல்லை. பொது பக்கம் தற்போதைக்கு உள்ளமைந்த 17 மாதிரித் திட்டங்களைக் காட்டுகிறது.'
                    : 'No schemes are stored in Firestore yet. The public Finder is currently displaying the 17 built-in reference schemes.'}
                </p>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={() => void handleSeedDefaults()}
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800"
                  >
                    Publish 17 sample schemes
                  </button>
                  <button
                    type="button"
                    onClick={openAddDrawer}
                    className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100"
                  >
                    Add custom scheme
                  </button>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                      <th className="py-3 px-4">Scheme</th>
                      <th className="py-3 px-4">Level</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4 text-right">Age</th>
                      <th className="py-3 px-4 text-right">Max income</th>
                      <th className="py-3 px-4 text-right">Docs</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {filteredRows.map((scheme) => (
                      <tr
                        key={scheme.slug}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4 max-w-xs">
                          <p className="font-semibold text-slate-900 dark:text-white truncate">
                            {lang === 'ta' ? scheme.nameTa : scheme.nameEn}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate font-mono">
                            {scheme.slug}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {scheme.level === 'state' ? 'Tamil Nadu' : 'Central'}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {scheme.category}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300 text-right tabular-nums whitespace-nowrap">
                          {scheme.minAge}–{scheme.maxAge}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300 text-right tabular-nums whitespace-nowrap">
                          {formatInr(scheme.maxIncome)}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300 text-right tabular-nums">
                          {scheme.requiredDocs.length}
                        </td>
                        <td className="py-3 px-4 text-xs whitespace-nowrap">
                          <span
                            className={
                              scheme.published
                                ? 'font-medium text-emerald-700 dark:text-emerald-400'
                                : 'text-slate-500 dark:text-slate-400'
                            }
                          >
                            {scheme.published ? 'Published' : 'Draft'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditDrawer(scheme)}
                              aria-label={`Edit ${scheme.nameEn}`}
                              className="p-1.5 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(scheme)}
                              aria-label={`Delete ${scheme.nameEn}`}
                              className="p-1.5 rounded text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      ) : (
        <section className="max-w-2xl space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Add administrator
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Ask the colleague to visit <span className="font-mono">/admin/login</span>, sign in
              with Google, and share their Firebase UID.
            </p>
            <form onSubmit={handleAddAdmin} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={newAdminUid}
                onChange={(e) => setNewAdminUid(e.target.value)}
                placeholder="Firebase Auth UID"
                className="px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
              <input
                type="email"
                required
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                placeholder="Email address"
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={addingAdmin}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800 disabled:opacity-50"
                >
                  {addingAdmin ? 'Adding...' : 'Grant admin access'}
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
            <div className="p-4 text-xs text-slate-500 dark:text-slate-400">
              Primary owner: <span className="font-medium text-slate-900 dark:text-white">{user.email}</span> (UID: <span className="font-mono">{user.uid}</span>)
            </div>
            {admins.map((adm) => (
              <div key={adm.uid} className="p-4 flex items-center justify-between gap-4 text-xs">
                <div>
                  <p className="font-medium text-slate-900 dark:text-white">{adm.email}</p>
                  <p className="font-mono text-slate-500 dark:text-slate-400">{adm.uid}</p>
                </div>
                {adm.uid !== user.uid && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await removeAdminRecord(adm.uid);
                        await loadAdminData();
                        showToast('Admin removed.', 'info');
                      } catch (err) {
                        showToast(formatFirestoreUserMessage(err, lang), 'error');
                      }
                    }}
                    className="text-rose-700 dark:text-rose-400 hover:underline font-medium"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Add / Edit Slide-Over Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={isEdit ? 'Edit scheme' : 'Add scheme'}>
          <button
            type="button"
            aria-label="Close drawer"
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-slate-950/45"
          />
          <aside className="relative z-10 w-full max-w-2xl h-full overflow-y-auto bg-white dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800 flex flex-col">
            <div className="sticky top-0 z-10 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {isEdit ? 'Edit scheme' : 'Add new scheme'}
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveScheme} className="p-6 space-y-5 flex-1">
              {formErrors.length > 0 && (
                <div className="p-3.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-800 dark:text-rose-200 space-y-1">
                  {formErrors.map((err, i) => (
                    <p key={i}>• {err}</p>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Name (English)
                  </label>
                  <input
                    type="text"
                    required
                    value={form.nameEn}
                    onChange={(e) => setForm((f) => ({ ...f, nameEn: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Name (Tamil)
                  </label>
                  <input
                    type="text"
                    required
                    value={form.nameTa}
                    onChange={(e) => setForm((f) => ({ ...f, nameTa: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Slug ID
                  </label>
                  <input
                    type="text"
                    disabled={isEdit}
                    value={form.slug}
                    placeholder="auto-from-name"
                    onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                    className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Level
                  </label>
                  <select
                    value={form.level}
                    onChange={(e) => setForm((f) => ({ ...f, level: e.target.value as SchemeLevel }))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  >
                    <option value="state">Tamil Nadu (State)</option>
                    <option value="central">Central</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, category: e.target.value as SchemeCategory }))
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  >
                    {ALL_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {pick(CATEGORY_LABELS[c], 'en')}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Benefit (English)
                  </label>
                  <input
                    type="text"
                    required
                    value={form.benefitEn}
                    onChange={(e) => setForm((f) => ({ ...f, benefitEn: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Benefit (Tamil)
                  </label>
                  <input
                    type="text"
                    required
                    value={form.benefitTa}
                    onChange={(e) => setForm((f) => ({ ...f, benefitTa: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Summary (English)
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={form.summaryEn}
                    onChange={(e) => setForm((f) => ({ ...f, summaryEn: e.target.value }))}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Summary (Tamil)
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={form.summaryTa}
                    onChange={(e) => setForm((f) => ({ ...f, summaryTa: e.target.value }))}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Department (English)
                  </label>
                  <input
                    type="text"
                    required
                    value={form.departmentEn}
                    onChange={(e) => setForm((f) => ({ ...f, departmentEn: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Department (Tamil)
                  </label>
                  <input
                    type="text"
                    required
                    value={form.departmentTa}
                    onChange={(e) => setForm((f) => ({ ...f, departmentTa: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Min age
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={120}
                    value={form.minAge}
                    onChange={(e) => setForm((f) => ({ ...f, minAge: Number(e.target.value) }))}
                    className="w-full px-3 py-2 text-sm tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Max age
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={120}
                    value={form.maxAge}
                    onChange={(e) => setForm((f) => ({ ...f, maxAge: Number(e.target.value) }))}
                    className="w-full px-3 py-2 text-sm tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Max income (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={LIMITS.incomeMax}
                    value={form.maxIncome}
                    onChange={(e) => setForm((f) => ({ ...f, maxIncome: Number(e.target.value) }))}
                    className="w-full px-3 py-2 text-sm tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    State rule
                  </label>
                  <select
                    value={form.stateRequirement}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, stateRequirement: e.target.value as StateRequirement }))
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  >
                    <option value="Tamil Nadu">Tamil Nadu</option>
                    <option value="any">Any state</option>
                  </select>
                </div>
              </div>

              {/* Multi-select eligibility filters */}
              <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div>
                  <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Allowed genders (leave unchecked for all)
                  </p>
                  <div className="flex flex-wrap gap-4 text-xs">
                    {ALL_GENDERS.map((g: Gender) => (
                      <label key={g} className="inline-flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={form.genders.includes(g)}
                          onChange={() =>
                            setForm((f) => ({ ...f, genders: toggleArrayValue(f.genders, g) }))
                          }
                        />
                        <span>{GENDER_LABELS[g].en}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Allowed communities (leave unchecked for all)
                  </p>
                  <div className="flex flex-wrap gap-4 text-xs">
                    {ALL_COMMUNITIES.map((c: Community) => (
                      <label key={c} className="inline-flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={form.communities.includes(c)}
                          onChange={() =>
                            setForm((f) => ({
                              ...f,
                              communities: toggleArrayValue(f.communities, c),
                            }))
                          }
                        />
                        <span>{c}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Allowed occupations (leave unchecked for all)
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                    {ALL_OCCUPATIONS.map((o: Occupation) => (
                      <label key={o} className="inline-flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={form.occupations.includes(o)}
                          onChange={() =>
                            setForm((f) => ({
                              ...f,
                              occupations: toggleArrayValue(f.occupations, o),
                            }))
                          }
                        />
                        <span>{OCCUPATION_LABELS[o].en}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Required documents
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {ALL_DOCUMENTS.map((d: DocumentId) => (
                      <label key={d} className="inline-flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={form.requiredDocs.includes(d)}
                          onChange={() =>
                            setForm((f) => ({
                              ...f,
                              requiredDocs: toggleArrayValue(f.requiredDocs, d),
                            }))
                          }
                        />
                        <span>{DOCUMENT_LABELS[d].en}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Steps (English, one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={stepsEnRaw}
                    onChange={(e) => setStepsEnRaw(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Steps (Tamil, one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={stepsTaRaw}
                    onChange={(e) => setStepsTaRaw(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Official URL (https://)
                  </label>
                  <input
                    type="url"
                    required
                    value={form.officialUrl}
                    onChange={(e) => setForm((f) => ({ ...f, officialUrl: e.target.value }))}
                    className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Helpline
                  </label>
                  <input
                    type="text"
                    value={form.helpline}
                    onChange={(e) => setForm((f) => ({ ...f, helpline: e.target.value }))}
                    className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={form.published}
                  onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))}
                />
                <span>Published (visible in public Scheme Finder)</span>
              </label>

              <div className="sticky bottom-0 bg-white dark:bg-slate-950 pt-4 pb-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-sm font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800 disabled:opacity-60"
                >
                  {submitting ? 'Saving...' : isEdit ? 'Save changes' : 'Create scheme'}
                </button>
              </div>
            </form>
          </aside>
        </div>
      )}

      {/* Delete confirmation modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4" role="dialog" aria-modal="true" aria-label="Confirm deletion">
          <button
            type="button"
            aria-label="Cancel delete"
            onClick={() => setDeleteTarget(null)}
            className="fixed inset-0 bg-slate-950/50"
          />
          <div className="relative z-10 max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Delete scheme?</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              This will permanently remove{' '}
              <span className="font-semibold text-slate-900 dark:text-white">
                {deleteTarget.nameEn}
              </span>{' '}
              from Firestore.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="px-4 py-2 text-sm font-semibold rounded-lg bg-rose-700 text-white hover:bg-rose-800 disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
