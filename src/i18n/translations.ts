import type {
  BookmarkStatus,
  DocumentId,
  Gender,
  Language,
  Occupation,
  SchemeCategory,
} from '../types';

export type BiText = { en: string; ta: string };

export const GENDER_LABELS: Record<Gender, BiText> = {
  female: { en: 'Female', ta: 'பெண்' },
  male: { en: 'Male', ta: 'ஆண்' },
  transgender: { en: 'Transgender', ta: 'திருநங்கை / திருநம்பி' },
};

export const OCCUPATION_LABELS: Record<Occupation, BiText> = {
  student: { en: 'Student', ta: 'மாணவர்' },
  farmer: { en: 'Farmer', ta: 'விவசாயி' },
  salaried: { en: 'Salaried', ta: 'ஊதியப் பணியாளர்' },
  self_employed: { en: 'Self-employed / Business', ta: 'சுயதொழில் / வணிகம்' },
  homemaker: { en: 'Homemaker', ta: 'இல்லத்தரசி' },
  daily_wage: { en: 'Daily wage / Unorganised', ta: 'தினக்கூலி / அமைப்புசாரா' },
  unemployed: { en: 'Unemployed', ta: 'வேலையில்லாதவர்' },
  retired: { en: 'Retired / Senior citizen', ta: 'ஓய்வு பெற்றவர் / மூத்த குடிமகன்' },
};

export const DOCUMENT_LABELS: Record<DocumentId, BiText> = {
  aadhaar: { en: 'Aadhaar Card', ta: 'ஆதார் அட்டை' },
  income_cert: { en: 'Income Certificate', ta: 'வருமானச் சான்றிதழ்' },
  community_cert: { en: 'Community Certificate', ta: 'சாதிச் சான்றிதழ்' },
  ration_card: { en: 'Ration / Smart Card', ta: 'குடும்ப அட்டை' },
  bank_passbook: { en: 'Bank Passbook (Aadhaar-linked)', ta: 'வங்கிப் புத்தகம் (ஆதார் இணைப்பு)' },
  bonafide: { en: 'Bonafide / College ID', ta: 'கல்லூரிப் படிப்புச் சான்று' },
  land_patta: { en: 'Land Patta / Chitta', ta: 'நிலப் பட்டா / சிட்டா' },
  age_proof: { en: 'Age / Birth Proof', ta: 'வயது / பிறப்புச் சான்று' },
  pan_card: { en: 'PAN Card', ta: 'பான் அட்டை (PAN)' },
  disability_cert: { en: 'Disability / Medical Certificate', ta: 'மாற்றுத்திறனாளி / மருத்துவச் சான்று' },
};

export const CATEGORY_LABELS: Record<SchemeCategory, BiText> = {
  Education: { en: 'Education', ta: 'கல்வி' },
  Health: { en: 'Health', ta: 'மருத்துவம்' },
  Agriculture: { en: 'Agriculture', ta: 'வேளாண்மை' },
  Housing: { en: 'Housing', ta: 'வீட்டுவசதி' },
  Pension: { en: 'Pension', ta: 'ஓய்வூதியம்' },
  Women: { en: 'Women', ta: 'மகளிர்' },
  Business: { en: 'Business', ta: 'தொழில்' },
};

export const STATUS_LABELS: Record<BookmarkStatus, BiText> = {
  bookmarked: { en: 'Bookmarked', ta: 'சேமிக்கப்பட்டது' },
  preparing: { en: 'Preparing docs', ta: 'ஆவணத் தயாரிப்பு' },
  applied: { en: 'Applied', ta: 'விண்ணப்பித்தது' },
  approved: { en: 'Approved', ta: 'அங்கீகரிக்கப்பட்டது' },
};

export const UI_COPY = {
  brand: { en: 'Scheme Finder', ta: 'திட்ட தேடல்' },
  navFinder: { en: 'Finder', ta: 'திட்டங்கள்' },
  navToolkit: { en: 'Toolkit', ta: 'கருவிகள்' },
  navStudio: { en: 'Poster Studio', ta: 'சுவரொட்டி' },
  navSaved: { en: 'Saved', ta: 'சேமித்தவை' },
  navAdmin: { en: 'Admin', ta: 'நிர்வாகம்' },
  signIn: { en: 'Sign in', ta: 'உள்நுழை' },
  signOut: { en: 'Sign out', ta: 'வெளியேறு' },
  heroTitle: {
    en: 'Find Tamil Nadu and Central schemes you qualify for',
    ta: 'நீங்கள் தகுதியுள்ள தமிழ்நாடு மற்றும் மத்திய அரசுத் திட்டங்களை அறியுங்கள்',
  },
  heroLead: {
    en: 'Enter your details once to review matching schemes, exact reasons for exclusions, and a Have / Missing document checklist.',
    ta: 'உங்கள் விவரங்களை ஒருமுறை உள்ளிட்டால் பொருந்தும் திட்டங்கள், தகுதியற்ற காரணங்கள் மற்றும் ஆவணச் சரிபார்ப்புப் பட்டியலை உடனே காணலாம்.',
  },
  sampleNotice: {
    en: 'Sample scheme data — confirm final terms on the official portal before applying.',
    ta: 'மாதிரித் திட்டத் தரவு — விண்ணப்பிக்கும் முன் அதிகாரப்பூர்வ இணையதளத்தில் உறுதிப்படுத்தவும்.',
  },
  liveCatalog: { en: 'Live Firestore catalog', ta: 'நேரடி தரவுத்தளப் பட்டியல்' },
  referenceCatalog: { en: 'Built-in 17 sample schemes', ta: 'உள்ளமைந்த 17 மாதிரித் திட்டங்கள்' },
  statTotal: { en: 'Total schemes', ta: 'மொத்த திட்டங்கள்' },
  statEligible: { en: 'Eligible', ta: 'தகுதியுள்ளவை' },
  statNotEligible: { en: 'Not eligible', ta: 'தகுதியற்றவை' },
  statSaved: { en: 'Saved', ta: 'சேமித்தவை' },
  formHeading: { en: 'Your details', ta: 'உங்கள் விவரங்கள்' },
  formSub: {
    en: 'Used to match eligibility rules. Nothing is saved unless you sign in and click Save profile.',
    ta: 'தகுதியைச் சரிபார்க்க மட்டுமே. உள்நுழைந்து சேமிக்காத வரை எதுவும் சேமிக்கப்படாது.',
  },
  age: { en: 'Age (years)', ta: 'வயது (ஆண்டுகள்)' },
  income: { en: 'Annual family income (₹)', ta: 'ஆண்டு குடும்ப வருமானம் (₹)' },
  gender: { en: 'Gender', ta: 'பாலினம்' },
  occupation: { en: 'Occupation', ta: 'தொழில்' },
  category: { en: 'Community category', ta: 'சமூகப் பிரிவு' },
  state: { en: 'State of residence', ta: 'வசிக்கும் மாநிலம்' },
  stateTn: { en: 'Tamil Nadu', ta: 'தமிழ்நாடு' },
  stateOther: { en: 'Other state', ta: 'பிற மாநிலம்' },
  docsOwned: { en: 'Documents you have', ta: 'உங்களிடம் உள்ள ஆவணங்கள்' },
  checkBtn: { en: 'Check eligibility', ta: 'தகுதியைச் சரிபார்' },
  resetBtn: { en: 'Reset', ta: 'மீட்டமை' },
  saveProfileBtn: { en: 'Save profile', ta: 'சுயவிவரத்தைச் சேமி' },
  saving: { en: 'Saving...', ta: 'சேமிக்கிறது...' },
  profileSaved: { en: 'Profile saved to your account.', ta: 'சுயவிவரம் கணக்கில் சேமிக்கப்பட்டது.' },
  quickPresets: { en: 'Quick test profiles', ta: 'விரைவு மாதிரி சுயவிவரங்கள்' },
  all: { en: 'All', ta: 'அனைத்தும்' },
  tamilNadu: { en: 'Tamil Nadu', ta: 'தமிழ்நாடு' },
  central: { en: 'Central', ta: 'மத்திய அரசு' },
  searchPlaceholder: {
    en: 'Search scheme name, benefit, or department...',
    ta: 'திட்டப் பெயர், நன்மை அல்லது துறையைத் தேடுங்கள்...',
  },
  have: { en: 'Have', ta: 'உள்ளது' },
  missing: { en: 'Missing', ta: 'இல்லை' },
  whyNotEligible: { en: 'Why not eligible', ta: 'தகுதியற்ற காரணங்கள்' },
  docChecklist: { en: 'Document checklist', ta: 'ஆவணச் சரிபார்ப்புப் பட்டியல்' },
  viewDetails: { en: 'Details', ta: 'விவரங்கள்' },
  save: { en: 'Save', ta: 'சேமி' },
  saved: { en: 'Saved', ta: 'சேமிக்கப்பட்டது' },
  createPoster: { en: 'Create poster', ta: 'சுவரொட்டி உருவாக்கு' },
  officialPortal: { en: 'Official site', ta: 'அதிகாரப்பூர்வ தளம்' },
  lightMode: { en: 'Light', ta: 'ஒளி' },
  darkMode: { en: 'Dark', ta: 'இருள்' },
  footerNote: {
    en: 'Scheme Finder is a public guidance tool. Verify deadlines and rules on official government websites.',
    ta: 'திட்ட தேடல் ஒரு வழிகாட்டல் கருவி மட்டுமே. இறுதி விதிகளை அதிகாரப்பூர்வ அரசுத் தளங்களில் சரிபார்க்கவும்.',
  },
  noResults: {
    en: 'No schemes match your current filter.',
    ta: 'உங்கள் வடிகட்டிக்குப் பொருந்தும் திட்டங்கள் இல்லை.',
  },
  clearFilters: { en: 'Clear filters', ta: 'வடிகட்டிகளை நீக்கு' },
  howToApply: { en: 'How to apply', ta: 'விண்ணப்பிக்கும் முறை' },
  eligibilityRules: { en: 'Eligibility rules', ta: 'தகுதி விதிமுறைகள்' },
  department: { en: 'Department', ta: 'துறை' },
  helpline: { en: 'Helpline', ta: 'உதவி எண்' },
  ageRange: { en: 'Age range', ta: 'வயது வரம்பு' },
  maxIncome: { en: 'Max annual income', ta: 'அதிகபட்ச ஆண்டு வருமானம்' },
  residency: { en: 'Residency', ta: 'வசிப்பிடம்' },
  anyState: { en: 'All Indian states', ta: 'அனைத்து மாநிலங்களும்' },
  allGroups: { en: 'All', ta: 'அனைவரும்' },
  close: { en: 'Close', ta: 'மூடு' },
  years: { en: 'years', ta: 'வயது' },
  upTo: { en: 'Up to', ta: 'வரை' },
  docsReady: (have: number, total: number, lang: Language) =>
    lang === 'ta'
      ? `${total} ஆவணங்களில் ${have} உள்ளது`
      : `${have} of ${total} documents ready`,
};

export function pick(text: BiText, lang: Language): string {
  return lang === 'ta' ? text.ta : text.en;
}
