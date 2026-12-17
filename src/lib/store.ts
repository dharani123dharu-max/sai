import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  isFirestoreOfflineError,
  OperationType,
} from './firebase';
import { DEFAULT_SCHEMES } from '../data/defaultSchemes';
import { isSafeHttpsUrl, LIMITS, normalizeProfileForFirestore } from './validation';
import type {
  AdminRecord,
  AspectRatio,
  BookmarkStatus,
  CitizenProfileInput,
  Language,
  PosterDraft,
  PosterSource,
  Scheme,
  SchemeBookmark,
} from '../types';

function formatTimestamp(ts: unknown): string | undefined {
  if (!ts || typeof ts !== 'object') return undefined;
  const maybe = ts as Timestamp;
  if (typeof maybe.toDate === 'function') {
    return maybe.toDate().toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }
  return undefined;
}

export async function ensureUserDocument(user: User, preferredLang: Language): Promise<void> {
  if (!user.emailVerified || !user.email) return;
  const userPath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const displayName = (user.displayName ?? '').slice(0, 120);
  const photoURL =
    user.photoURL && isSafeHttpsUrl(user.photoURL) ? user.photoURL.slice(0, 500) : '';

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        email: user.email.slice(0, 254),
        photoURL,
        role: 'citizen',
        preferredLang,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existing = snap.data();
      const changed =
        existing.displayName !== displayName ||
        existing.photoURL !== photoURL ||
        existing.preferredLang !== preferredLang;
      if (changed) {
        await updateDoc(ref, {
          displayName,
          photoURL,
          preferredLang,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email === BOOTSTRAPPED_ADMIN_EMAIL) return true;
  const adminPath = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, adminPath);
  }
}

function mapSchemeDoc(data: Record<string, unknown>, id: string): Scheme {
  return {
    slug: String(data.slug ?? id),
    nameEn: String(data.nameEn ?? ''),
    nameTa: String(data.nameTa ?? ''),
    summaryEn: String(data.summaryEn ?? ''),
    summaryTa: String(data.summaryTa ?? ''),
    benefitEn: String(data.benefitEn ?? ''),
    benefitTa: String(data.benefitTa ?? ''),
    level: data.level === 'central' ? 'central' : 'state',
    category: (data.category as Scheme['category']) ?? 'Education',
    departmentEn: String(data.departmentEn ?? ''),
    departmentTa: String(data.departmentTa ?? ''),
    minAge: Number(data.minAge ?? 0),
    maxAge: Number(data.maxAge ?? 120),
    maxIncome: Number(data.maxIncome ?? 0),
    genders: Array.isArray(data.genders) ? (data.genders as Scheme['genders']) : [],
    occupations: Array.isArray(data.occupations) ? (data.occupations as Scheme['occupations']) : [],
    communities: Array.isArray(data.communities) ? (data.communities as Scheme['communities']) : [],
    stateRequirement: data.stateRequirement === 'Tamil Nadu' ? 'Tamil Nadu' : 'any',
    requiredDocs: Array.isArray(data.requiredDocs) ? (data.requiredDocs as Scheme['requiredDocs']) : [],
    stepsEn: Array.isArray(data.stepsEn) ? (data.stepsEn as string[]) : [],
    stepsTa: Array.isArray(data.stepsTa) ? (data.stepsTa as string[]) : [],
    officialUrl: String(data.officialUrl ?? 'https://www.tn.gov.in/'),
    helpline: String(data.helpline ?? ''),
    published: Boolean(data.published),
    createdBy: typeof data.createdBy === 'string' ? data.createdBy : undefined,
  };
}

export async function fetchPublishedSchemes(): Promise<{
  schemes: Scheme[];
  isFromFirestore: boolean;
}> {
  const path = 'schemes';
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { schemes: DEFAULT_SCHEMES, isFromFirestore: false };
  }
  try {
    const q = query(collection(db, path), where('published', '==', true), limit(100));
    const snap = await getDocs(q);
    if (snap.empty) {
      return { schemes: DEFAULT_SCHEMES, isFromFirestore: false };
    }
    const items = snap.docs.map((d) => mapSchemeDoc(d.data() as Record<string, unknown>, d.id));
    items.sort((a, b) => a.nameEn.localeCompare(b.nameEn));
    return { schemes: items, isFromFirestore: true };
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      return { schemes: DEFAULT_SCHEMES, isFromFirestore: false };
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllSchemesAdmin(): Promise<Scheme[]> {
  const path = 'schemes';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => mapSchemeDoc(d.data() as Record<string, unknown>, d.id));
    items.sort((a, b) => a.nameEn.localeCompare(b.nameEn));
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

function toSchemeEditablePayload(scheme: Scheme) {
  return {
    nameEn: scheme.nameEn.trim().slice(0, LIMITS.nameEnMax),
    nameTa: scheme.nameTa.trim().slice(0, LIMITS.nameTaMax),
    summaryEn: scheme.summaryEn.trim().slice(0, LIMITS.summaryEnMax),
    summaryTa: scheme.summaryTa.trim().slice(0, LIMITS.summaryTaMax),
    benefitEn: scheme.benefitEn.trim().slice(0, LIMITS.benefitEnMax),
    benefitTa: scheme.benefitTa.trim().slice(0, LIMITS.benefitTaMax),
    level: scheme.level,
    category: scheme.category,
    departmentEn: scheme.departmentEn.trim().slice(0, LIMITS.departmentEnMax),
    departmentTa: scheme.departmentTa.trim().slice(0, LIMITS.departmentTaMax),
    minAge: Math.trunc(scheme.minAge),
    maxAge: Math.trunc(scheme.maxAge),
    maxIncome: Math.round(scheme.maxIncome),
    genders: scheme.genders.slice(0, 3),
    occupations: scheme.occupations.slice(0, 8),
    communities: scheme.communities.slice(0, 5),
    stateRequirement: scheme.stateRequirement,
    requiredDocs: scheme.requiredDocs.slice(0, 12),
    stepsEn: scheme.stepsEn
      .map((s) => s.trim().slice(0, LIMITS.stepEnMax))
      .filter(Boolean)
      .slice(0, LIMITS.maxSteps),
    stepsTa: scheme.stepsTa
      .map((s) => s.trim().slice(0, LIMITS.stepTaMax))
      .filter(Boolean)
      .slice(0, LIMITS.maxSteps),
    officialUrl: scheme.officialUrl.trim().slice(0, LIMITS.officialUrlMax),
    helpline: scheme.helpline.trim().slice(0, LIMITS.helplineMax),
    published: Boolean(scheme.published),
  };
}

export async function saveScheme(scheme: Scheme, uid: string, isEdit: boolean): Promise<void> {
  const path = `schemes/${scheme.slug}`;
  const ref = doc(db, 'schemes', scheme.slug);
  const editable = toSchemeEditablePayload(scheme);
  try {
    if (isEdit) {
      await updateDoc(ref, {
        ...editable,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        slug: scheme.slug,
        ...editable,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isEdit ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteScheme(slug: string): Promise<void> {
  const path = `schemes/${slug}`;
  try {
    await deleteDoc(doc(db, 'schemes', slug));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedMissingDefaultSchemes(
  uid: string,
  existingSlugs: Set<string>,
): Promise<number> {
  const missing = DEFAULT_SCHEMES.filter((s) => !existingSlugs.has(s.slug));
  if (missing.length === 0) return 0;
  try {
    const batch = writeBatch(db);
    for (const scheme of missing) {
      const ref = doc(db, 'schemes', scheme.slug);
      batch.set(ref, {
        slug: scheme.slug,
        ...toSchemeEditablePayload(scheme),
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return missing.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'schemes');
  }
}

export async function fetchSavedProfile(uid: string): Promise<CitizenProfileInput | null> {
  const path = `users/${uid}/profiles/default`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'profiles', 'default'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return normalizeProfileForFirestore({
      age: Number(d.age ?? 20),
      income: Number(d.income ?? 0),
      gender: d.gender as CitizenProfileInput['gender'],
      occupation: d.occupation as CitizenProfileInput['occupation'],
      category: d.category as CitizenProfileInput['category'],
      state: d.state as CitizenProfileInput['state'],
      documents: Array.isArray(d.documents) ? (d.documents as CitizenProfileInput['documents']) : [],
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCitizenProfile(uid: string, input: CitizenProfileInput): Promise<void> {
  const path = `users/${uid}/profiles/default`;
  const ref = doc(db, 'users', uid, 'profiles', 'default');
  const normalized = normalizeProfileForFirestore(input);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        ...normalized,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        userId: uid,
        ...normalized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchBookmarks(uid: string): Promise<SchemeBookmark[]> {
  const path = `users/${uid}/bookmarks`;
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        userId: String(data.userId ?? uid),
        schemeId: String(data.schemeId ?? d.id),
        schemeNameEn: String(data.schemeNameEn ?? ''),
        schemeNameTa: String(data.schemeNameTa ?? ''),
        status: (data.status as BookmarkStatus) ?? 'bookmarked',
        note: String(data.note ?? ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addBookmark(uid: string, scheme: Scheme): Promise<void> {
  const path = `users/${uid}/bookmarks/${scheme.slug}`;
  try {
    await setDoc(doc(db, 'users', uid, 'bookmarks', scheme.slug), {
      userId: uid,
      schemeId: scheme.slug,
      schemeNameEn: scheme.nameEn.slice(0, LIMITS.nameEnMax),
      schemeNameTa: scheme.nameTa.slice(0, LIMITS.nameTaMax),
      status: 'bookmarked',
      note: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBookmark(
  uid: string,
  schemeId: string,
  status: BookmarkStatus,
  note: string,
): Promise<void> {
  const path = `users/${uid}/bookmarks/${schemeId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'bookmarks', schemeId), {
      status,
      note: note.slice(0, LIMITS.noteMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeBookmark(uid: string, schemeId: string): Promise<void> {
  const path = `users/${uid}/bookmarks/${schemeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'bookmarks', schemeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPosters(uid: string): Promise<PosterDraft[]> {
  const path = `users/${uid}/posters`;
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        userId: String(data.userId ?? uid),
        title: String(data.title ?? 'Untitled poster'),
        schemeId: String(data.schemeId ?? ''),
        aspectRatio: (data.aspectRatio as AspectRatio) ?? '3:4',
        source: (data.source as PosterSource) ?? 'template',
        prompt: String(data.prompt ?? ''),
        svgContent: String(data.svgContent ?? ''),
        updatedAtLabel: formatTimestamp(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function savePosterDraft(
  uid: string,
  payload: {
    title: string;
    schemeId: string;
    aspectRatio: AspectRatio;
    source: PosterSource;
    prompt: string;
    svgContent: string;
  },
  existingId?: string,
): Promise<string> {
  if (payload.svgContent.length > LIMITS.svgMaxChars) {
    throw new Error(
      `SVG exceeds the ${Math.round(LIMITS.svgMaxChars / 1000)} KB cloud draft limit. Export it as .svg directly instead.`,
    );
  }
  const id = existingId || `poster_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `users/${uid}/posters/${id}`;
  const ref = doc(db, 'users', uid, 'posters', id);
  const title = payload.title.trim().slice(0, LIMITS.posterTitleMax) || 'Scheme poster';
  const schemeId = payload.schemeId.trim().slice(0, 128);
  const prompt = payload.prompt.trim().slice(0, LIMITS.promptMax);

  try {
    if (existingId) {
      await updateDoc(ref, {
        title,
        schemeId,
        aspectRatio: payload.aspectRatio,
        prompt,
        svgContent: payload.svgContent,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        userId: uid,
        title,
        schemeId,
        aspectRatio: payload.aspectRatio,
        source: payload.source,
        prompt,
        svgContent: payload.svgContent,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deletePosterDraft(uid: string, posterId: string): Promise<void> {
  const path = `users/${uid}/posters/${posterId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'posters', posterId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAdmins(): Promise<AdminRecord[]> {
  const path = 'admins';
  try {
    const q = query(collection(db, path), where('role', '==', 'admin'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid ?? d.id),
        email: String(data.email ?? ''),
        role: 'admin',
        grantedBy: String(data.grantedBy ?? ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addAdminRecord(
  grantedBy: string,
  targetUid: string,
  email: string,
): Promise<void> {
  const path = `admins/${targetUid}`;
  try {
    await setDoc(doc(db, 'admins', targetUid), {
      uid: targetUid.trim(),
      email: email.trim().slice(0, 254),
      role: 'admin',
      grantedBy,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminRecord(targetUid: string): Promise<void> {
  const path = `admins/${targetUid}`;
  try {
    await deleteDoc(doc(db, 'admins', targetUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
