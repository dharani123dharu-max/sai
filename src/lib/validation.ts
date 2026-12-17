import type {
  AspectRatio,
  BookmarkStatus,
  CitizenProfileInput,
  Community,
  DocumentId,
  Gender,
  Language,
  Occupation,
  Scheme,
  SchemeCategory,
} from '../types';

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const HTTPS_PATTERN = /^https:\/\/.*$/;

export const LIMITS = {
  ageMin: 0,
  ageMax: 120,
  incomeMin: 0,
  incomeMax: 100_000_000,
  slugMax: 128,
  nameEnMax: 180,
  nameTaMax: 240,
  summaryEnMax: 600,
  summaryTaMax: 800,
  benefitEnMax: 180,
  benefitTaMax: 240,
  departmentEnMax: 180,
  departmentTaMax: 240,
  officialUrlMax: 400,
  helplineMax: 80,
  noteMax: 600,
  posterTitleMax: 160,
  promptMax: 1500,
  svgMaxChars: 350_000,
  maxSteps: 10,
  stepEnMax: 300,
  stepTaMax: 400,
} as const;

export const ALL_GENDERS: Gender[] = ['female', 'male', 'transgender'];

export const ALL_OCCUPATIONS: Occupation[] = [
  'student',
  'farmer',
  'salaried',
  'self_employed',
  'homemaker',
  'daily_wage',
  'unemployed',
  'retired',
];

export const ALL_COMMUNITIES: Community[] = ['OC', 'BC', 'MBC/DNC', 'SC', 'ST'];

export const ALL_CATEGORIES: SchemeCategory[] = [
  'Education',
  'Health',
  'Agriculture',
  'Housing',
  'Pension',
  'Women',
  'Business',
];

export const ALL_DOCUMENTS: DocumentId[] = [
  'aadhaar',
  'income_cert',
  'community_cert',
  'ration_card',
  'bank_passbook',
  'bonafide',
  'land_patta',
  'age_proof',
  'pan_card',
  'disability_cert',
];

export const ALL_BOOKMARK_STATUSES: BookmarkStatus[] = [
  'bookmarked',
  'preparing',
  'applied',
  'approved',
];

export const ALL_ASPECT_RATIOS: AspectRatio[] = ['3:4', '1:1', '4:3', '16:9', '9:16'];

export function sanitizeSlug(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, LIMITS.slugMax);
}

export function isSafeHttpsUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export interface ProfileValidationErrors {
  age?: string;
  income?: string;
}

export function validateProfileInput(
  ageRaw: string,
  incomeRaw: string,
  lang: Language,
): { valid: true; age: number; income: number } | { valid: false; errors: ProfileValidationErrors } {
  const errors: ProfileValidationErrors = {};
  const ageTrim = ageRaw.trim();
  const incomeTrim = incomeRaw.trim();

  if (ageTrim === '' || !/^-?\d+$/.test(ageTrim)) {
    errors.age =
      lang === 'ta'
        ? '0 முதல் 120 வரையிலான முழு எண்ணாக வயதை உள்ளிடவும்.'
        : 'Enter age as a whole number between 0 and 120.';
  } else {
    const ageNum = Number(ageTrim);
    if (!Number.isInteger(ageNum) || ageNum < LIMITS.ageMin || ageNum > LIMITS.ageMax) {
      errors.age =
        lang === 'ta'
          ? 'வயது 0 முதல் 120 ஆண்டுகளுக்குள் இருக்க வேண்டும்.'
          : 'Age must be between 0 and 120 years.';
    }
  }

  if (incomeTrim === '' || Number.isNaN(Number(incomeTrim))) {
    errors.income =
      lang === 'ta'
        ? 'சரியான ஆண்டு குடும்ப வருமானத்தை (₹) உள்ளிடவும்.'
        : 'Enter a valid annual family income in INR.';
  } else {
    const incomeNum = Number(incomeTrim);
    if (!Number.isFinite(incomeNum) || incomeNum < LIMITS.incomeMin || incomeNum > LIMITS.incomeMax) {
      errors.income =
        lang === 'ta'
          ? 'வருமானம் ₹0 முதல் ₹10,00,00,000-க்குள் இருக்க வேண்டும்.'
          : 'Annual income must be between ₹0 and ₹10,00,00,000.';
    }
  }

  if (errors.age || errors.income) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    age: Number(ageTrim),
    income: Math.round(Number(incomeTrim)),
  };
}

export function normalizeProfileForFirestore(profile: CitizenProfileInput): CitizenProfileInput {
  return {
    age: Math.min(LIMITS.ageMax, Math.max(LIMITS.ageMin, Math.trunc(profile.age))),
    income: Math.min(LIMITS.incomeMax, Math.max(LIMITS.incomeMin, Math.round(profile.income))),
    gender: ALL_GENDERS.includes(profile.gender) ? profile.gender : 'female',
    occupation: ALL_OCCUPATIONS.includes(profile.occupation) ? profile.occupation : 'student',
    category: ALL_COMMUNITIES.includes(profile.category) ? profile.category : 'OC',
    state: profile.state === 'Tamil Nadu' ? 'Tamil Nadu' : 'Other',
    documents: Array.from(new Set(profile.documents.filter((d) => ALL_DOCUMENTS.includes(d)))).slice(0, 15),
  };
}

export function validateSchemePayload(scheme: Scheme, lang: Language): string[] {
  const errs: string[] = [];
  const t = (en: string, ta: string) => (lang === 'ta' ? ta : en);

  if (scheme.slug.length < 2 || scheme.slug.length > LIMITS.slugMax || !ID_PATTERN.test(scheme.slug)) {
    errs.push(t('Slug must be 2–128 characters using letters, numbers, hyphens, or underscores.', 'குறியீடு 2–128 எழுத்துகள் (எழுத்து, எண், -, _) மட்டுமே கொண்டிருக்க வேண்டும்.'));
  }
  if (scheme.nameEn.trim().length < 2 || scheme.nameEn.trim().length > LIMITS.nameEnMax) {
    errs.push(t('English name must be 2–180 characters.', 'ஆங்கிலப் பெயர் 2–180 எழுத்துகளாக இருக்க வேண்டும்.'));
  }
  if (scheme.nameTa.trim().length < 2 || scheme.nameTa.trim().length > LIMITS.nameTaMax) {
    errs.push(t('Tamil name must be 2–240 characters.', 'தமிழ்ப் பெயர் 2–240 எழுத்துகளாக இருக்க வேண்டும்.'));
  }
  if (scheme.summaryEn.trim().length < 10 || scheme.summaryEn.trim().length > LIMITS.summaryEnMax) {
    errs.push(t('English summary must be 10–600 characters.', 'ஆங்கிலச் சுருக்கம் 10–600 எழுத்துகளாக இருக்க வேண்டும்.'));
  }
  if (scheme.summaryTa.trim().length < 10 || scheme.summaryTa.trim().length > LIMITS.summaryTaMax) {
    errs.push(t('Tamil summary must be 10–800 characters.', 'தமிழ்ச் சுருக்கம் 10–800 எழுத்துகளாக இருக்க வேண்டும்.'));
  }
  if (scheme.benefitEn.trim().length < 2 || scheme.benefitTa.trim().length < 2) {
    errs.push(t('Benefit is required in both English and Tamil.', 'நன்மை விவரம் ஆங்கிலம் மற்றும் தமிழில் தேவை.'));
  }
  if (scheme.departmentEn.trim().length < 2 || scheme.departmentTa.trim().length < 2) {
    errs.push(t('Department is required in both English and Tamil.', 'துறை பெயர் ஆங்கிலம் மற்றும் தமிழில் தேவை.'));
  }
  if (!Number.isInteger(scheme.minAge) || scheme.minAge < 0 || scheme.minAge > 120) {
    errs.push(t('Minimum age must be between 0 and 120.', 'குறைந்தபட்ச வயது 0–120க்குள் இருக்க வேண்டும்.'));
  }
  if (!Number.isInteger(scheme.maxAge) || scheme.maxAge < scheme.minAge || scheme.maxAge > 120) {
    errs.push(t('Maximum age must be between minimum age and 120.', 'அதிகபட்ச வயது குறைந்தபட்ச வயது முதல் 120க்குள் இருக்க வேண்டும்.'));
  }
  if (!Number.isFinite(scheme.maxIncome) || scheme.maxIncome < 0 || scheme.maxIncome > LIMITS.incomeMax) {
    errs.push(t('Maximum income must be between ₹0 and ₹10,00,00,000.', 'அதிகபட்ச வருமானம் ₹0–₹10,00,00,000க்குள் இருக்க வேண்டும்.'));
  }
  if (!isSafeHttpsUrl(scheme.officialUrl) || scheme.officialUrl.length > LIMITS.officialUrlMax) {
    errs.push(t('Official URL must start with https:// (max 400 characters).', 'அதிகாரப்பூர்வ இணையதள முகவரி https:// உடன் தொடங்க வேண்டும்.'));
  }
  if (scheme.requiredDocs.length === 0) {
    errs.push(t('Select at least one required document.', 'குறைந்தது ஒரு தேவையான ஆவணத்தைத் தேர்ந்தெடுக்கவும்.'));
  }
  return errs;
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}
