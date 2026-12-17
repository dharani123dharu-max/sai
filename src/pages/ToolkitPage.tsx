import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Check,
  Copy,
  ExternalLink,
  Layers,
  Plus,
  Printer,
  Trash2,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  DOCUMENT_GUIDES,
  OFFICIAL_HELPLINES,
  SAMPLE_FAMILY,
  type FamilyMember,
} from '../data/toolkitData';
import { evaluateAllSchemes } from '../lib/eligibility';
import {
  copyTextToClipboard,
  readLocalFamily,
  readLocalOwnedDocs,
  writeLocalFamily,
  writeLocalOwnedDocs,
} from '../lib/localPrefs';
import {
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
import { CivicDivider, ReadinessBar, SchemeArtwork } from '../components/SchemeArtwork';
import type {
  Community,
  DocumentId,
  Gender,
  Occupation,
  Scheme,
  StateOption,
} from '../types';

type ToolkitTab = 'family' | 'docs';

export function ToolkitPage() {
  const { lang, schemes, showToast } = useApp();
  const isTa = lang === 'ta';
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab: ToolkitTab = searchParams.get('tab') === 'docs' ? 'docs' : 'family';

  // Family members (persisted locally so it works offline in VS Code too)
  const [members, setMembers] = useState<FamilyMember[]>(() => readLocalFamily());
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('');
  const [ageRaw, setAgeRaw] = useState('');
  const [incomeRaw, setIncomeRaw] = useState('120000');
  const [gender, setGender] = useState<Gender>('female');
  const [occupation, setOccupation] = useState<Occupation>('student');
  const [category, setCategory] = useState<Community>('BC');
  const [stateOpt, setStateOpt] = useState<StateOption>('Tamil Nadu');
  const [formErrors, setFormErrors] = useState<ProfileValidationErrors & { name?: string }>({});

  // Owned documents (shared with Finder via localStorage)
  const [ownedDocs, setOwnedDocs] = useState<DocumentId[]>(() => readLocalOwnedDocs());
  const ownedSet = useMemo(() => new Set(ownedDocs), [ownedDocs]);

  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    writeLocalFamily(members);
  }, [members]);

  useEffect(() => {
    writeLocalOwnedDocs(ownedDocs);
  }, [ownedDocs]);

  function setTab(tab: ToolkitTab) {
    const next = new URLSearchParams(searchParams);
    if (tab === 'docs') next.set('tab', 'docs');
    else next.delete('tab');
    setSearchParams(next, { replace: true });
  }

  function handleAddMember(e: FormEvent) {
    e.preventDefault();
    const cleanName = name.trim();
    const val = validateProfileInput(ageRaw, incomeRaw, lang);
    if (!cleanName || !val.valid) {
      setFormErrors({
        ...(val.valid ? {} : val.errors),
        name: cleanName ? undefined : isTa ? 'பெயரை உள்ளிடவும்.' : 'Enter a name or label.',
      });
      return;
    }
    if (members.length >= 6) {
      showToast(isTa ? 'அதிகபட்சம் 6 உறுப்பினர்கள் மட்டுமே.' : 'Up to 6 household members allowed.', 'info');
      return;
    }
    const next: FamilyMember = {
      id: `fam-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName.slice(0, 40),
      relation: relation.trim().slice(0, 30) || (isTa ? 'உறுப்பினர்' : 'Member'),
      profile: {
        age: val.age,
        income: val.income,
        gender,
        occupation,
        category,
        state: stateOpt,
        documents: [...ownedDocs],
      },
    };
    setMembers((prev) => [...prev, next]);
    setName('');
    setRelation('');
    setAgeRaw('');
    setFormErrors({});
  }

  function handleLoadSampleFamily() {
    setMembers(SAMPLE_FAMILY.map((m) => ({ ...m, profile: { ...m.profile, documents: [...m.profile.documents] } })));
    showToast(
      isTa ? '4 உறுப்பினர்கள் கொண்ட மாதிரி தமிழ்நாடு குடும்பம் ஏற்றப்பட்டது.' : 'Loaded sample 4-member Tamil Nadu family.',
      'success',
    );
  }

  function toggleOwnedDoc(docId: DocumentId) {
    setOwnedDocs((prev) =>
      prev.includes(docId) ? prev.filter((d) => d !== docId) : [...prev, docId],
    );
  }

  async function handleCopyNumber(id: string, num: string) {
    const ok = await copyTextToClipboard(num);
    if (ok) {
      setCopiedId(id);
      showToast(isTa ? `${num} நகலெடுக்கப்பட்டது.` : `Copied ${num}`, 'success');
      window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    }
  }

  // Evaluate all family members
  const householdSummary = useMemo(() => {
    const perMember = members.map((member) => {
      const mergedDocs = Array.from(new Set([...member.profile.documents, ...ownedDocs]));
      const evals = evaluateAllSchemes(schemes, { ...member.profile, documents: mergedDocs });
      const eligible = evals.filter((ev) => ev.eligible);
      return { member, eligible };
    });

    const uniqueMap = new Map<string, { scheme: Scheme; members: FamilyMember[] }>();
    let totalMatches = 0;
    for (const row of perMember) {
      totalMatches += row.eligible.length;
      for (const ev of row.eligible) {
        const existing = uniqueMap.get(ev.scheme.slug);
        if (existing) {
          existing.members.push(row.member);
        } else {
          uniqueMap.set(ev.scheme.slug, { scheme: ev.scheme, members: [row.member] });
        }
      }
    }

    const uniqueSchemes = Array.from(uniqueMap.values()).sort(
      (a, b) => b.members.length - a.members.length,
    );

    return { perMember, uniqueSchemes, totalMatches };
  }, [members, ownedDocs, schemes]);

  // Rank document guides by missing first, then number of schemes requiring the doc
  const rankedDocs = useMemo(() => {
    return DOCUMENT_GUIDES.map((guide) => {
      const matchingSchemes = schemes.filter((s) => s.requiredDocs.includes(guide.id));
      return { guide, count: matchingSchemes.length, have: ownedSet.has(guide.id) };
    }).sort((a, b) => {
      if (a.have !== b.have) return a.have ? 1 : -1;
      return b.count - a.count;
    });
  }, [ownedSet, schemes]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 space-y-8">
      {/* Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
            {isTa ? 'குடிமக்கள் கருவிகள் · இணையம் இல்லாமலும் இயங்கும்' : 'Citizen Toolkit · Works offline & locally'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
            {isTa ? 'குடும்பத் திட்டமிடல் & ஆவண வழிகாட்டி' : 'Family planner & document guide'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {isTa
              ? 'முழு குடும்பத்திற்கும் பொருந்தும் திட்டங்களை ஒரே இடத்தில் காணவும், தேவையான ஆவணங்களை எங்கு பெறுவது என்பதை அறியவும்.'
              : 'Check matching schemes for every member of your household at once, track which missing documents unlock the most benefits, and copy official helplines.'}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Toolkit view"
          className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shrink-0 print:hidden"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'family'}
            onClick={() => setTab('family')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'family'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {isTa ? 'குடும்பத் திட்டமிடல்' : 'Family planner'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'docs'}
            onClick={() => setTab('docs')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'docs'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {isTa ? 'ஆவண வழிகாட்டி' : 'Document guide'}
          </button>
        </div>
      </section>

      {activeTab === 'family' ? (
        <div className="space-y-8">
          {/* Summary strip */}
          <section className="grid grid-cols-1 sm:grid-cols-3 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900">
            <div className="px-5 py-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isTa ? 'குடும்ப உறுப்பினர்கள்' : 'Household members'}
              </p>
              <p className="font-display text-3xl font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">
                {members.length} <span className="text-sm font-sans font-normal text-slate-400">/ 6</span>
              </p>
            </div>
            <div className="px-5 py-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isTa ? 'தனித்தனி தகுதித் திட்டங்கள்' : 'Unique schemes unlocked'}
              </p>
              <p className="font-display text-3xl font-semibold text-teal-700 dark:text-teal-400 tabular-nums mt-0.5">
                {householdSummary.uniqueSchemes.length}
              </p>
            </div>
            <div className="px-5 py-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isTa ? 'மொத்த உறுப்பினர் பொருத்தங்கள்' : 'Total member matches'}
              </p>
              <p className="font-display text-3xl font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">
                {householdSummary.totalMatches}
              </p>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Add member form */}
            <aside className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5 print:hidden">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  {isTa ? 'உறுப்பினரைச் சேர்' : 'Add family member'}
                </h2>
                <button
                  type="button"
                  onClick={handleLoadSampleFamily}
                  className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap"
                >
                  {isTa ? 'மாதிரி குடும்பம்' : 'Load sample'}
                </button>
              </div>

              <form onSubmit={handleAddMember} noValidate className="space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="fam-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {isTa ? 'பெயர்' : 'Name'}
                    </label>
                    <input
                      id="fam-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={isTa ? 'காவ்யா' : 'Kavya'}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                    {formErrors.name && (
                      <p className="text-xs text-rose-700 dark:text-rose-400 mt-1">{formErrors.name}</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="fam-rel" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {isTa ? 'உறவு' : 'Relation'}
                    </label>
                    <input
                      id="fam-rel"
                      type="text"
                      value={relation}
                      onChange={(e) => setRelation(e.target.value)}
                      placeholder={isTa ? 'மகள் / தாய்' : 'Daughter / Mother'}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="fam-age" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {pick(UI_COPY.age, lang)}
                    </label>
                    <input
                      id="fam-age"
                      type="number"
                      inputMode="numeric"
                      value={ageRaw}
                      onChange={(e) => setAgeRaw(e.target.value)}
                      placeholder="20"
                      className="w-full px-3 py-2 text-sm tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                    {formErrors.age && (
                      <p className="text-xs text-rose-700 dark:text-rose-400 mt-1">{formErrors.age}</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="fam-inc" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {isTa ? 'வருமானம் (₹)' : 'Income (₹)'}
                    </label>
                    <input
                      id="fam-inc"
                      type="number"
                      inputMode="numeric"
                      value={incomeRaw}
                      onChange={(e) => setIncomeRaw(e.target.value)}
                      className="w-full px-3 py-2 text-sm tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                    {formErrors.income && (
                      <p className="text-xs text-rose-700 dark:text-rose-400 mt-1">{formErrors.income}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="fam-gen" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {pick(UI_COPY.gender, lang)}
                    </label>
                    <select
                      id="fam-gen"
                      value={gender}
                      onChange={(e) => setGender(e.target.value as Gender)}
                      className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    >
                      {ALL_GENDERS.map((g) => (
                        <option key={g} value={g}>{pick(GENDER_LABELS[g], lang)}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="fam-cat" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {isTa ? 'பிரிவு' : 'Community'}
                    </label>
                    <select
                      id="fam-cat"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as Community)}
                      className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    >
                      {ALL_COMMUNITIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="fam-occ" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {pick(UI_COPY.occupation, lang)}
                    </label>
                    <select
                      id="fam-occ"
                      value={occupation}
                      onChange={(e) => setOccupation(e.target.value as Occupation)}
                      className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    >
                      {ALL_OCCUPATIONS.map((o) => (
                        <option key={o} value={o}>{pick(OCCUPATION_LABELS[o], lang)}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="fam-st" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {isTa ? 'மாநிலம்' : 'State'}
                    </label>
                    <select
                      id="fam-st"
                      value={stateOpt}
                      onChange={(e) => setStateOpt(e.target.value as StateOption)}
                      className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    >
                      <option value="Tamil Nadu">{pick(UI_COPY.stateTn, lang)}</option>
                      <option value="Other">{pick(UI_COPY.stateOther, lang)}</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={members.length >= 6}
                  className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 disabled:opacity-50 inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isTa ? 'உறுப்பினரைச் சேர்' : 'Add member'}</span>
                </button>
              </form>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isTa
                  ? 'குடும்ப விவரங்கள் இந்த உலாவியில் மட்டுமே சேமிக்கப்படும்.'
                  : 'Household profiles are stored privately in this browser.'}
              </p>
            </aside>

            {/* Members + combined schemes */}
            <div className="lg:col-span-8 space-y-6">
              {members.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-4">
                  <Users className="w-8 h-8 text-teal-700 dark:text-teal-400 mx-auto" />
                  <div className="space-y-1">
                    <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                      {isTa ? 'இன்னும் குடும்ப உறுப்பினர்கள் இல்லை' : 'No household members added yet'}
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                      {isTa
                        ? 'உங்கள் குடும்ப உறுப்பினர்களைச் சேர்க்கவும் அல்லது 4 பேர் கொண்ட மாதிரி குடும்பத்தை ஏற்றிப் பார்க்கவும்.'
                        : 'Add members on the left or load a 4-member Tamil Nadu household to see all matching schemes together.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLoadSampleFamily}
                    className="px-4 py-2 text-sm font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-colors"
                  >
                    {isTa ? 'மாதிரி தமிழ்நாடு குடும்பத்தை ஏற்று' : 'Load sample 4-member family'}
                  </button>
                </div>
              ) : (
                <>
                  {/* Member roster */}
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                        {isTa ? 'சேர்க்கப்பட்ட உறுப்பினர்கள்' : 'Household roster'}
                      </h2>
                      <div className="flex items-center gap-3 text-xs font-medium print:hidden">
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>{isTa ? 'அச்சிடு' : 'Print report'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setMembers([])}
                          className="text-rose-700 dark:text-rose-400 hover:underline whitespace-nowrap"
                        >
                          {isTa ? 'அனைத்தையும் நீக்கு' : 'Clear all'}
                        </button>
                      </div>
                    </div>
                    <div className="divide-y divide-slate-200 dark:divide-slate-800">
                      {householdSummary.perMember.map(({ member, eligible }) => (
                        <div key={member.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 dark:text-white">
                              {member.name}
                              <span className="font-normal text-slate-500 dark:text-slate-400">
                                {' · '}
                                {member.relation}
                              </span>
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                              {member.profile.age} {pick(UI_COPY.years, lang)}
                              {' · '}
                              {formatInr(member.profile.income)}
                              {' · '}
                              {pick(OCCUPATION_LABELS[member.profile.occupation], lang)}
                              {' · '}
                              {member.profile.category}
                              {' · '}
                              {member.profile.state === 'Tamil Nadu' ? pick(UI_COPY.stateTn, lang) : pick(UI_COPY.stateOther, lang)}
                            </p>
                          </div>
                          <div className="flex items-center gap-4 shrink-0">
                            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums whitespace-nowrap">
                              {eligible.length} {isTa ? 'திட்டங்கள்' : 'eligible'}
                            </span>
                            <button
                              type="button"
                              onClick={() => setMembers((prev) => prev.filter((m) => m.id !== member.id))}
                              aria-label={`Remove ${member.name}`}
                              className="p-1.5 rounded text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 print:hidden"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Unique schemes matrix */}
                  <div className="space-y-3">
                    <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                      {isTa ? 'குடும்பத்திற்குப் பொருந்தும் திட்டங்கள்' : 'Schemes unlocked for your household'}
                    </h2>
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
                      {householdSummary.uniqueSchemes.map(({ scheme, members: matched }) => (
                        <article
                          key={scheme.slug}
                          className="p-5 flex items-start gap-4 break-inside-avoid"
                        >
                          <div className="hidden sm:block shrink-0 print:hidden">
                            <SchemeArtwork
                              category={scheme.category}
                              level={scheme.level}
                              variant="thumb"
                              className="w-14 h-14 rounded-lg"
                            />
                          </div>
                          <div className="flex-1 min-w-0 space-y-1.5">
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {scheme.level === 'state' ? pick(UI_COPY.tamilNadu, lang) : pick(UI_COPY.central, lang)}
                              {' · '}
                              {pick(CATEGORY_LABELS[scheme.category], lang)}
                            </p>
                            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                                {isTa ? scheme.nameTa : scheme.nameEn}
                              </h3>
                              <p className="text-sm font-semibold text-teal-800 dark:text-teal-300 tabular-nums shrink-0">
                                {isTa ? scheme.benefitTa : scheme.benefitEn}
                              </p>
                            </div>
                            <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                              {isTa ? 'தகுதியுள்ளவர்கள்: ' : 'Eligible: '}
                              {matched.map((m) => `${m.name} (${m.relation})`).join(' · ')}
                            </p>
                            <div className="pt-1 flex items-center gap-4 text-xs font-medium print:hidden">
                              <Link
                                to={`/?scheme=${encodeURIComponent(scheme.slug)}`}
                                className="text-teal-700 dark:text-teal-400 hover:underline"
                              >
                                {pick(UI_COPY.viewDetails, lang)}
                              </Link>
                              <Link
                                to={`/studio?scheme=${encodeURIComponent(scheme.slug)}`}
                                className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-400"
                              >
                                <Layers className="w-3.5 h-3.5" />
                                <span>{pick(UI_COPY.createPoster, lang)}</span>
                              </Link>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Document Procurement Guide */
        <div className="space-y-6">
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {isTa ? 'உங்கள் ஆவணத் தயார்நிலை' : 'Your document readiness'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {isTa
                    ? 'இங்கே குறிப்பது திட்ட தேடல் பக்கத்திலும் தானாகப் புதுப்பிக்கப்படும். அதிகத் திட்டங்களுக்குத் தேவையான இல்லாத ஆவணங்கள் முதலில் காட்டப்படும்.'
                    : 'Synced with the Finder checklist. Missing documents required by the most schemes appear first.'}
                </p>
              </div>
              <span className="font-mono text-sm font-semibold text-teal-800 dark:text-teal-300 tabular-nums">
                {ownedDocs.length} / {ALL_DOCUMENTS.length}
              </span>
            </div>
            <ReadinessBar ready={ownedDocs.length} total={ALL_DOCUMENTS.length} />
          </section>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
            {rankedDocs.map(({ guide, count, have }) => {
              const safeUrl = isSafeHttpsUrl(guide.portalUrl) ? guide.portalUrl : null;
              return (
                <div key={guide.id} className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex items-center gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={have}
                          onChange={() => toggleOwnedDoc(guide.id)}
                          className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 accent-teal-700"
                        />
                        <span className="text-base font-bold text-slate-900 dark:text-white">
                          {pick(DOCUMENT_LABELS[guide.id], lang)}
                        </span>
                      </label>
                      <span
                        className={`text-xs font-semibold ${
                          have ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {have ? pick(UI_COPY.have, lang) : pick(UI_COPY.missing, lang)}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {'· '}
                        {isTa
                          ? `${count} திட்டங்களுக்குத் தேவை`
                          : `Used by ${count} of ${schemes.length} schemes`}
                      </span>
                    </div>

                    <dl className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-2 text-xs pt-1">
                      <div>
                        <dt className="text-slate-500 dark:text-slate-400 font-medium">
                          {isTa ? 'எங்கு பெறுவது' : 'Where to get it'}
                        </dt>
                        <dd className="text-slate-800 dark:text-slate-200 mt-0.5 leading-relaxed">
                          {isTa ? guide.whereTa : guide.whereEn}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500 dark:text-slate-400 font-medium">
                          {isTa ? 'எடுத்துச் செல்ல வேண்டியவை' : 'What to bring'}
                        </dt>
                        <dd className="text-slate-800 dark:text-slate-200 mt-0.5 leading-relaxed">
                          {isTa ? guide.bringTa : guide.bringEn}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500 dark:text-slate-400 font-medium">
                          {isTa ? 'வழக்கமான காலம்' : 'Typical turnaround'}
                        </dt>
                        <dd className="text-slate-800 dark:text-slate-200 mt-0.5 leading-relaxed">
                          {isTa ? guide.timeTa : guide.timeEn}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  {safeUrl && (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap shrink-0 self-start"
                    >
                      <span>{guide.portalLabel}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <CivicDivider className="print:hidden" />

      {/* Official Helplines Directory */}
      <section className="space-y-4 break-inside-avoid">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
            {isTa ? 'அதிகாரப்பூர்வ இலவச உதவி எண்கள்' : 'Official toll-free helplines'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isTa
              ? 'தமிழ்நாடு மற்றும் மத்திய அரசுத் திட்டங்களுக்கான விரைவு தொடர்பு எண்கள்.'
              : 'Quick-reference numbers for Tamil Nadu and Central welfare scheme support.'}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 divide-slate-200 dark:divide-slate-800">
          {OFFICIAL_HELPLINES.map((h, idx) => (
            <div
              key={h.id}
              className={`px-5 py-4 flex items-center justify-between gap-4 ${
                idx >= 2 ? 'md:border-t md:border-slate-200 md:dark:border-slate-800' : ''
              } ${idx % 2 === 1 ? 'md:border-l md:border-slate-200 md:dark:border-slate-800' : ''}`}
            >
              <div className="min-w-0">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {h.scope === 'Tamil Nadu' ? pick(UI_COPY.tamilNadu, lang) : pick(UI_COPY.central, lang)}
                </p>
                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {isTa ? h.nameTa : h.nameEn}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {isTa ? h.noteTa : h.noteEn}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleCopyNumber(h.id, h.number)}
                aria-label={`Copy ${h.number}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-mono font-semibold text-slate-900 dark:text-white hover:border-teal-600 dark:hover:border-teal-400 whitespace-nowrap shrink-0 tabular-nums transition-colors"
              >
                <span>{h.number}</span>
                {copiedId === h.id ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 print:hidden" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-slate-400 print:hidden" />
                )}
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
