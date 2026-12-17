import type {
  CitizenProfileInput,
  EligibilityEvaluation,
  IneligibilityReason,
  Scheme,
} from '../types';
import { formatInr } from './validation';
import { GENDER_LABELS, OCCUPATION_LABELS } from '../i18n/translations';

export function evaluateScheme(scheme: Scheme, profile: CitizenProfileInput): EligibilityEvaluation {
  const reasons: IneligibilityReason[] = [];

  if (scheme.stateRequirement === 'Tamil Nadu' && profile.state !== 'Tamil Nadu') {
    reasons.push({
      code: 'state',
      en: 'Only open to residents of Tamil Nadu.',
      ta: 'தமிழ்நாட்டில் வசிப்பவர்களுக்கு மட்டுமே இத்திட்டம் பொருந்தும்.',
    });
  }

  if (profile.age < scheme.minAge) {
    reasons.push({
      code: 'age',
      en: `Minimum eligible age is ${scheme.minAge} (you entered ${profile.age}).`,
      ta: `குறைந்தபட்ச வயது ${scheme.minAge} (நீங்கள் உள்ளிட்டது ${profile.age}).`,
    });
  } else if (profile.age > scheme.maxAge) {
    reasons.push({
      code: 'age',
      en: `Maximum eligible age is ${scheme.maxAge} (you entered ${profile.age}).`,
      ta: `அதிகபட்ச வயது ${scheme.maxAge} (நீங்கள் உள்ளிட்டது ${profile.age}).`,
    });
  }

  if (profile.income > scheme.maxIncome) {
    reasons.push({
      code: 'income',
      en: `Annual family income must be ${formatInr(scheme.maxIncome)} or below (you entered ${formatInr(profile.income)}).`,
      ta: `ஆண்டு குடும்ப வருமானம் ${formatInr(scheme.maxIncome)} அல்லது அதற்குள் இருக்க வேண்டும் (நீங்கள் உள்ளிட்டது ${formatInr(profile.income)}).`,
    });
  }

  if (scheme.genders.length > 0 && !scheme.genders.includes(profile.gender)) {
    const allowedEn = scheme.genders.map((g) => GENDER_LABELS[g].en).join(' or ');
    const allowedTa = scheme.genders.map((g) => GENDER_LABELS[g].ta).join(' அல்லது ');
    reasons.push({
      code: 'gender',
      en: `Restricted to ${allowedEn} applicants.`,
      ta: `${allowedTa} விண்ணப்பதாரர்களுக்கு மட்டுமே.`,
    });
  }

  if (scheme.occupations.length > 0 && !scheme.occupations.includes(profile.occupation)) {
    const allowedEn = scheme.occupations.map((o) => OCCUPATION_LABELS[o].en).join(', ');
    const allowedTa = scheme.occupations.map((o) => OCCUPATION_LABELS[o].ta).join(', ');
    reasons.push({
      code: 'occupation',
      en: `Occupation must be: ${allowedEn}.`,
      ta: `தேவையான தொழில்: ${allowedTa}.`,
    });
  }

  if (scheme.communities.length > 0 && !scheme.communities.includes(profile.category)) {
    const allowed = scheme.communities.join(', ');
    reasons.push({
      code: 'community',
      en: `Open only to ${allowed} community categories.`,
      ta: `${allowed} பிரிவு விண்ணப்பதாரர்களுக்கு மட்டுமே.`,
    });
  }

  const owned = new Set(profile.documents);
  const haveDocs = scheme.requiredDocs.filter((d) => owned.has(d));
  const missingDocs = scheme.requiredDocs.filter((d) => !owned.has(d));

  return {
    scheme,
    eligible: reasons.length === 0,
    reasons,
    haveDocs,
    missingDocs,
  };
}

export function evaluateAllSchemes(
  schemes: Scheme[],
  profile: CitizenProfileInput,
): EligibilityEvaluation[] {
  return schemes
    .map((scheme) => evaluateScheme(scheme, profile))
    .sort((a, b) => {
      if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
      if (a.eligible && b.eligible) {
        return a.missingDocs.length - b.missingDocs.length;
      }
      return a.reasons.length - b.reasons.length;
    });
}
