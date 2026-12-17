import type { CitizenProfileInput, DocumentId } from '../types';

export interface DocumentGuide {
  id: DocumentId;
  whereEn: string;
  whereTa: string;
  timeEn: string;
  timeTa: string;
  bringEn: string;
  bringTa: string;
  portalLabel: string;
  portalUrl: string;
}

export const DOCUMENT_GUIDES: DocumentGuide[] = [
  {
    id: 'aadhaar',
    whereEn: 'Aadhaar Seva Kendra, post office, or bank enrolment centre',
    whereTa: 'ஆதார் சேவை மையம், அஞ்சலகம் அல்லது வங்கி பதிவு மையம்',
    timeEn: '15–30 days (e-Aadhaar instant download)',
    timeTa: '15–30 நாட்கள் (இ-ஆதார் உடனடி பதிவிறக்கம்)',
    bringEn: 'Proof of identity and proof of address',
    bringTa: 'அடையாளச் சான்று மற்றும் முகவரிச் சான்று',
    portalLabel: 'myaadhaar.uidai.gov.in',
    portalUrl: 'https://myaadhaar.uidai.gov.in/',
  },
  {
    id: 'income_cert',
    whereEn: 'TN e-Sevai portal or nearest e-Sevai centre (verified by VAO / RI / Tahsildar)',
    whereTa: 'தமிழ்நாடு இ-சேவை இணையதளம் அல்லது அருகிலுள்ள இ-சேவை மையம் (VAO / வட்டாட்சியர்)',
    timeEn: '7–15 working days (valid 1 year)',
    timeTa: '7–15 வேலை நாட்கள் (1 ஆண்டு செல்லுபடி)',
    bringEn: 'Aadhaar, ration card, photo, self-declaration, salary slip if employed',
    bringTa: 'ஆதார், குடும்ப அட்டை, புகைப்படம், சுய உறுதிமொழி, சம்பளச் சான்று (இருப்பின்)',
    portalLabel: 'tnesevai.tn.gov.in',
    portalUrl: 'https://www.tnesevai.tn.gov.in/',
  },
  {
    id: 'community_cert',
    whereEn: 'TN e-Sevai portal or nearest e-Sevai centre (issued by Revenue Department)',
    whereTa: 'தமிழ்நாடு இ-சேவை மையம் / வருவாய்த் துறை',
    timeEn: '7–15 working days',
    timeTa: '7–15 வேலை நாட்கள்',
    bringEn: 'Aadhaar, ration card, parent community certificate or school TC',
    bringTa: 'ஆதார், குடும்ப அட்டை, பெற்றோர் சாதிச் சான்று அல்லது பள்ளி TC',
    portalLabel: 'tnesevai.tn.gov.in',
    portalUrl: 'https://www.tnesevai.tn.gov.in/',
  },
  {
    id: 'ration_card',
    whereEn: 'TNPDS portal or Taluk Supply Office / e-Sevai centre',
    whereTa: 'TNPDS இணையதளம் அல்லது வட்ட வழங்கல் அலுவலகம் / இ-சேவை மையம்',
    timeEn: '15–30 days (digital smart card PDF available)',
    timeTa: '15–30 நாட்கள் (டிஜிட்டல் அட்டை பதிவிறக்கம் உண்டு)',
    bringEn: 'Head of family photo, Aadhaar of all members, address proof, surrender cert (if moving)',
    bringTa: 'குடும்பத் தலைவர் புகைப்படம், அனைவரின் ஆதார், முகவரிச் சான்று',
    portalLabel: 'tnpds.gov.in',
    portalUrl: 'https://www.tnpds.gov.in/',
  },
  {
    id: 'bank_passbook',
    whereEn: 'Any scheduled commercial bank, India Post Payments Bank, or cooperative bank',
    whereTa: 'எந்தவொரு வங்கி, அஞ்சலக வங்கி அல்லது கூட்டுறவு வங்கி கிளை',
    timeEn: 'Same day to 3 days (request Aadhaar DBT seeding)',
    timeTa: 'அதே நாள் முதல் 3 நாட்கள் (ஆதார் DBT இணைப்பு கோரவும்)',
    bringEn: 'Aadhaar, PAN (optional for basic account), 2 passport photos',
    bringTa: 'ஆதார், பான் (விருப்பம்), 2 பாஸ்போர்ட் புகைப்படங்கள்',
    portalLabel: 'pmjdy.gov.in',
    portalUrl: 'https://pmjdy.gov.in/',
  },
  {
    id: 'bonafide',
    whereEn: 'Your school, polytechnic, ITI, or college administrative office',
    whereTa: 'உங்கள் பள்ளி, பாலிடெக்னிக், ITI அல்லது கல்லூரி அலுவலகம்',
    timeEn: '1–3 working days',
    timeTa: '1–3 வேலை நாட்கள்',
    bringEn: 'Student ID card, current-year fee receipt, Aadhaar number',
    bringTa: 'மாணவர் அடையாள அட்டை, நடப்பு ஆண்டு கட்டண ரசீது, ஆதார் எண்',
    portalLabel: 'scholarships.gov.in',
    portalUrl: 'https://scholarships.gov.in/',
  },
  {
    id: 'land_patta',
    whereEn: 'Tamil Nadu Land Records (eservices.tn.gov.in) or Taluk office / e-Sevai',
    whereTa: 'தமிழ்நாடு நில ஆவண இணையதளம் அல்லது வட்டாட்சியர் அலுவலகம்',
    timeEn: 'Instant online view (certified copy 7–15 days)',
    timeTa: 'ஆன்லைனில் உடனடியாக (சான்றளிக்கப்பட்ட நகல் 7–15 நாட்கள்)',
    bringEn: 'District, taluk, village, patta number or survey/sub-division number',
    bringTa: 'மாவட்டம், வட்டம், கிராமம், பட்டா எண் அல்லது புல எண்',
    portalLabel: 'eservices.tn.gov.in',
    portalUrl: 'https://eservices.tn.gov.in/',
  },
  {
    id: 'age_proof',
    whereEn: 'Birth certificate via crstn.org, Aadhaar, or SSLC mark sheet',
    whereTa: 'பிறப்புச் சான்றிதழ் (crstn.org), ஆதார் அல்லது 10ஆம் வகுப்பு மதிப்பெண் பட்டியல்',
    timeEn: 'Instant online download for digitized births',
    timeTa: 'டிஜிட்டல் பதிவுகளுக்கு உடனடி பதிவிறக்கம்',
    bringEn: 'Date of birth, hospital/municipality details, or school certificate',
    bringTa: 'பிறந்த தேதி, மருத்துவமனை/நகராட்சி விவரம் அல்லது பள்ளிச் சான்று',
    portalLabel: 'crstn.org',
    portalUrl: 'https://www.crstn.org/',
  },
  {
    id: 'pan_card',
    whereEn: 'Income Tax e-Filing portal (instant e-PAN) or Protean / UTIITSL / e-Sevai',
    whereTa: 'வருமான வரி இணையதளம் (உடனடி இ-பான்) அல்லது இ-சேவை மையம்',
    timeEn: 'Instant free e-PAN with Aadhaar OTP (physical card 10–15 days)',
    timeTa: 'ஆதார் OTP மூலம் உடனடி இ-பான் (அட்டை 10–15 நாட்கள்)',
    bringEn: 'Aadhaar linked to an active mobile number',
    bringTa: 'கைபேசி எண்ணுடன் இணைக்கப்பட்ட ஆதார்',
    portalLabel: 'incometax.gov.in',
    portalUrl: 'https://www.incometax.gov.in/',
  },
  {
    id: 'disability_cert',
    whereEn: 'UDID portal or District Differently Abled Welfare Office / Govt hospital board',
    whereTa: 'UDID இணையதளம் அல்லது மாவட்ட மாற்றுத்திறனாளிகள் நல அலுவலகம்',
    timeEn: '15–30 days after medical assessment',
    timeTa: 'மருத்துவப் பரிசோதனைக்குப் பிறகு 15–30 நாட்கள்',
    bringEn: 'Aadhaar, passport photo, medical reports, existing state passbook (if any)',
    bringTa: 'ஆதார், புகைப்படம், மருத்துவ அறிக்கைகள்',
    portalLabel: 'swavlambancard.gov.in',
    portalUrl: 'https://www.swavlambancard.gov.in/',
  },
];

export interface HelplineEntry {
  id: string;
  nameEn: string;
  nameTa: string;
  number: string;
  scope: 'Tamil Nadu' | 'Central';
  noteEn: string;
  noteTa: string;
}

export const OFFICIAL_HELPLINES: HelplineEntry[] = [
  {
    id: 'cm-helpline',
    nameEn: 'CM Helpline (Mudhalvarin Mugavari)',
    nameTa: 'முதல்வரின் முகவரி உதவி மையம்',
    number: '1100',
    scope: 'Tamil Nadu',
    noteEn: 'General state scheme queries & grievance tracking',
    noteTa: 'மாநிலத் திட்ட சந்தேகங்கள் மற்றும் புகார்கள்',
  },
  {
    id: 'tn-esevai',
    nameEn: 'TN e-Sevai / TNeGA Helpdesk',
    nameTa: 'தமிழ்நாடு இ-சேவை உதவி மையம்',
    number: '1800-425-6000',
    scope: 'Tamil Nadu',
    noteEn: 'Income, community, nativity certificates & applications',
    noteTa: 'வருமானம், சாதி, இருப்பிடச் சான்றிதழ்கள்',
  },
  {
    id: 'cmchis',
    nameEn: 'CMCHIS Health Insurance',
    nameTa: 'முதலமைச்சரின் மருத்துவக் காப்பீடு',
    number: '1800-425-3993',
    scope: 'Tamil Nadu',
    noteEn: 'Empanelled hospitals & health card support',
    noteTa: 'மருத்துவமனைப் பட்டியல் மற்றும் காப்பீட்டு அட்டை',
  },
  {
    id: 'tn-health',
    nameEn: 'Tamil Nadu Health Helpline',
    nameTa: 'தமிழ்நாடு மருத்துவ உதவி எண்',
    number: '104',
    scope: 'Tamil Nadu',
    noteEn: '24×7 medical guidance & maternal welfare queries',
    noteTa: '24×7 மருத்துவ வழிகாட்டல்',
  },
  {
    id: 'ayushman',
    nameEn: 'Ayushman Bharat (PM-JAY)',
    nameTa: 'ஆயுஷ்மான் பாரத் (PM-JAY)',
    number: '14555',
    scope: 'Central',
    noteEn: 'Central health card eligibility & claims',
    noteTa: 'மத்திய மருத்துவக் காப்பீட்டுத் தகுதி',
  },
  {
    id: 'pm-kisan',
    nameEn: 'PM-KISAN Farmer Helpline',
    nameTa: 'பி.எம்-கிசான் விவசாயி உதவி எண்',
    number: '155261',
    scope: 'Central',
    noteEn: 'e-KYC, instalment status & land seeding',
    noteTa: 'e-KYC மற்றும் தவணை நிலை சரிபார்ப்பு',
  },
  {
    id: 'women-helpline',
    nameEn: 'Women Helpline',
    nameTa: 'மகளிர் உதவி எண்',
    number: '181',
    scope: 'Central',
    noteEn: '24×7 support & women welfare referrals',
    noteTa: '24×7 மகளிர் உதவி மற்றும் வழிகாட்டல்',
  },
  {
    id: 'elder-line',
    nameEn: 'Elder Line (Senior Citizens)',
    nameTa: 'மூத்த குடிமக்கள் உதவி எண்',
    number: '14567',
    scope: 'Central',
    noteEn: 'Pension guidance & senior citizen assistance',
    noteTa: 'ஓய்வூதிய வழிகாட்டல் மற்றும் உதவி',
  },
];

export interface FamilyMember {
  id: string;
  name: string;
  relation: string;
  profile: CitizenProfileInput;
}

export const SAMPLE_FAMILY: FamilyMember[] = [
  {
    id: 'fam-1',
    name: 'Kavya',
    relation: 'Daughter',
    profile: {
      age: 20,
      income: 120000,
      gender: 'female',
      occupation: 'student',
      category: 'BC',
      state: 'Tamil Nadu',
      documents: ['aadhaar', 'bonafide', 'bank_passbook'],
    },
  },
  {
    id: 'fam-2',
    name: 'Lakshmi',
    relation: 'Mother',
    profile: {
      age: 44,
      income: 120000,
      gender: 'female',
      occupation: 'homemaker',
      category: 'BC',
      state: 'Tamil Nadu',
      documents: ['aadhaar', 'ration_card', 'bank_passbook'],
    },
  },
  {
    id: 'fam-3',
    name: 'Murugan',
    relation: 'Father',
    profile: {
      age: 48,
      income: 120000,
      gender: 'male',
      occupation: 'farmer',
      category: 'BC',
      state: 'Tamil Nadu',
      documents: ['aadhaar', 'ration_card', 'land_patta'],
    },
  },
  {
    id: 'fam-4',
    name: 'Subramanian',
    relation: 'Grandfather',
    profile: {
      age: 68,
      income: 60000,
      gender: 'male',
      occupation: 'retired',
      category: 'BC',
      state: 'Tamil Nadu',
      documents: ['aadhaar', 'ration_card', 'age_proof'],
    },
  },
];
