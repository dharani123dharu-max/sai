/**
 * Firestore Security Rules test suite (Phase 0 — Dirty Dozen payloads).
 * Run with the Firebase Emulator Suite + @firebase/rules-unit-testing when verifying locally.
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

const PROJECT_ID = 'sapient-eye-3c43l';
const RULES_PATH = path.resolve(process.cwd(), 'firestore.rules');
const ADMIN_EMAIL = 'dharani123dharu@gmail.com';

async function run() {
  const testEnv: RulesTestEnvironment = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: fs.readFileSync(RULES_PATH, 'utf8'),
    },
  });

  try {
    const alice = testEnv.authenticatedContext('alice', {
      email: 'alice@example.com',
      email_verified: true,
    });
    const bob = testEnv.authenticatedContext('bob', {
      email: 'bob@example.com',
      email_verified: true,
    });
    const spoofedAdmin = testEnv.authenticatedContext('mallory', {
      email: ADMIN_EMAIL,
      email_verified: false,
    });

    const aliceDb = alice.firestore();
    const bobDb = bob.firestore();
    const spoofDb = spoofedAdmin.firestore();

    // Seed valid user account for alice and bob
    await assertSucceeds(
      setDoc(doc(aliceDb, 'users/alice'), {
        uid: 'alice',
        displayName: 'Alice',
        email: 'alice@example.com',
        photoURL: '',
        role: 'citizen',
        preferredLang: 'en',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
    await assertSucceeds(
      setDoc(doc(bobDb, 'users/bob'), {
        uid: 'bob',
        displayName: 'Bob',
        email: 'bob@example.com',
        photoURL: '',
        role: 'citizen',
        preferredLang: 'en',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );

    // 1. Role escalation on signup
    const eve = testEnv.authenticatedContext('eve', {
      email: 'eve@example.com',
      email_verified: true,
    });
    await assertFails(
      setDoc(doc(eve.firestore(), 'users/eve'), {
        uid: 'eve',
        displayName: 'Eve',
        email: 'eve@example.com',
        photoURL: '',
        role: 'admin',
        preferredLang: 'en',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );

    // 2. Shadow / ghost field injection
    await assertFails(
      setDoc(doc(aliceDb, 'users/alice/profiles/default'), {
        userId: 'alice',
        age: 20,
        income: 150000,
        gender: 'female',
        occupation: 'student',
        category: 'BC',
        state: 'Tamil Nadu',
        documents: ['aadhaar'],
        isVerified: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );

    // 3. Cross-user PII read
    await assertFails(getDoc(doc(aliceDb, 'users/bob')));

    // 4. Blanket user listing
    await assertFails(getDocs(collection(aliceDb, 'users')));

    // 5. Identity spoofing on subcollection
    await assertFails(
      setDoc(doc(aliceDb, 'users/alice/bookmarks/pm-kisan'), {
        userId: 'bob',
        schemeId: 'pm-kisan',
        schemeNameEn: 'PM-KISAN',
        schemeNameTa: 'பிஎம்-கிசான்',
        status: 'bookmarked',
        note: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );

    // 6. Unverified admin email spoof
    await assertFails(
      setDoc(doc(spoofDb, 'schemes/hack-scheme'), {
        slug: 'hack-scheme',
        nameEn: 'Hack',
        nameTa: 'ஹேக்',
        summaryEn: 'Unauthorized scheme creation payload.',
        summaryTa: 'அங்கீகரிக்கப்படாத திட்டம்.',
        benefitEn: 'None',
        benefitTa: 'இல்லை',
        level: 'state',
        category: 'Education',
        departmentEn: 'Dept',
        departmentTa: 'துறை',
        minAge: 18,
        maxAge: 60,
        maxIncome: 100000,
        genders: [],
        occupations: [],
        communities: [],
        stateRequirement: 'any',
        requiredDocs: ['aadhaar'],
        stepsEn: ['Step 1'],
        stepsTa: ['படி 1'],
        officialUrl: 'https://example.gov.in',
        helpline: '1800',
        published: true,
        createdBy: 'mallory',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );

    // 7. Non-admin scheme delete
    await assertFails(deleteDoc(doc(aliceDb, 'schemes/ayushman-bharat')));

    // 8. Client-forged timestamp
    await assertFails(
      setDoc(doc(aliceDb, 'users/alice/posters/p1'), {
        userId: 'alice',
        title: 'Poster',
        schemeId: 'pm-kisan',
        aspectRatio: '3:4',
        source: 'template',
        prompt: '',
        svgContent: '<svg xmlns="http://www.w3.org/2000/svg"></svg>',
        createdAt: new Date('2020-01-01T00:00:00Z'),
        updatedAt: new Date('2020-01-01T00:00:00Z'),
      }),
    );

    // 9. Immutable field mutation
    await assertSucceeds(
      setDoc(doc(aliceDb, 'users/alice/bookmarks/pm-kisan'), {
        userId: 'alice',
        schemeId: 'pm-kisan',
        schemeNameEn: 'PM-KISAN',
        schemeNameTa: 'பிஎம்-கிசான்',
        status: 'bookmarked',
        note: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
    await assertFails(
      updateDoc(doc(aliceDb, 'users/alice/bookmarks/pm-kisan'), {
        schemeId: 'other',
        updatedAt: serverTimestamp(),
      }),
    );

    // 10. ID poisoning (over 128 chars)
    await assertFails(
      setDoc(doc(aliceDb, `users/alice/posters/${'a'.repeat(140)}`), {
        userId: 'alice',
        title: 'Bad ID',
        schemeId: '',
        aspectRatio: '1:1',
        source: 'template',
        prompt: '',
        svgContent: '<svg xmlns="http://www.w3.org/2000/svg"></svg>',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );

    // 11. Value poisoning (oversized SVG > 350,000 chars)
    await assertFails(
      setDoc(doc(aliceDb, 'users/alice/posters/p-huge'), {
        userId: 'alice',
        title: 'Huge',
        schemeId: '',
        aspectRatio: '1:1',
        source: 'upload',
        prompt: '',
        svgContent: `<svg>${'x'.repeat(350010)}</svg>`,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );

    // 12. Terminal state reversion
    await assertSucceeds(
      updateDoc(doc(aliceDb, 'users/alice/bookmarks/pm-kisan'), {
        status: 'approved',
        updatedAt: serverTimestamp(),
      }),
    );
    await assertFails(
      updateDoc(doc(aliceDb, 'users/alice/bookmarks/pm-kisan'), {
        status: 'applied',
        updatedAt: serverTimestamp(),
      }),
    );

    console.log('All 12 Dirty Dozen security assertions passed.');
  } finally {
    await testEnv.cleanup();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
