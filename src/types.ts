export type Language = 'en' | 'ta';
export type Theme = 'light' | 'dark';

export type Gender = 'female' | 'male' | 'transgender';

export type Occupation =
  | 'student'
  | 'farmer'
  | 'salaried'
  | 'self_employed'
  | 'homemaker'
  | 'daily_wage'
  | 'unemployed'
  | 'retired';

export type Community = 'OC' | 'BC' | 'MBC/DNC' | 'SC' | 'ST';

export type StateOption = 'Tamil Nadu' | 'Other';

export type StateRequirement = 'any' | 'Tamil Nadu';

export type SchemeLevel = 'state' | 'central';

export type SchemeCategory =
  | 'Education'
  | 'Health'
  | 'Agriculture'
  | 'Housing'
  | 'Pension'
  | 'Women'
  | 'Business';

export type DocumentId =
  | 'aadhaar'
  | 'income_cert'
  | 'community_cert'
  | 'ration_card'
  | 'bank_passbook'
  | 'bonafide'
  | 'land_patta'
  | 'age_proof'
  | 'pan_card'
  | 'disability_cert';

export type BookmarkStatus = 'bookmarked' | 'preparing' | 'applied' | 'approved';

export type AspectRatio = '1:1' | '2:3' | '3:2' | '3:4' | '4:3' | '4:5' | '5:4' | '9:16' | '16:9';

export type PosterSource = 'ai' | 'template' | 'upload';

export interface Scheme {
  slug: string;
  nameEn: string;
  nameTa: string;
  summaryEn: string;
  summaryTa: string;
  benefitEn: string;
  benefitTa: string;
  level: SchemeLevel;
  category: SchemeCategory;
  departmentEn: string;
  departmentTa: string;
  minAge: number;
  maxAge: number;
  maxIncome: number;
  genders: Gender[]; // empty = all
  occupations: Occupation[]; // empty = all
  communities: Community[]; // empty = all
  stateRequirement: StateRequirement;
  requiredDocs: DocumentId[];
  stepsEn: string[];
  stepsTa: string[];
  officialUrl: string;
  helpline: string;
  published: boolean;
  createdBy?: string;
}

export interface CitizenProfileInput {
  age: number;
  income: number;
  gender: Gender;
  occupation: Occupation;
  category: Community;
  state: StateOption;
  documents: DocumentId[];
}

export interface IneligibilityReason {
  code: 'age' | 'income' | 'gender' | 'occupation' | 'community' | 'state';
  en: string;
  ta: string;
}

export interface EligibilityEvaluation {
  scheme: Scheme;
  eligible: boolean;
  reasons: IneligibilityReason[];
  haveDocs: DocumentId[];
  missingDocs: DocumentId[];
}

export interface SchemeBookmark {
  userId: string;
  schemeId: string;
  schemeNameEn: string;
  schemeNameTa: string;
  status: BookmarkStatus;
  note: string;
}

export interface PosterDraft {
  id: string;
  userId: string;
  title: string;
  schemeId: string;
  aspectRatio: AspectRatio;
  source: PosterSource;
  prompt: string;
  svgContent: string;
  updatedAtLabel?: string;
}

export interface AdminRecord {
  uid: string;
  email: string;
  role: 'admin';
  grantedBy: string;
}
