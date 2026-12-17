import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { pick, UI_COPY } from '../i18n/translations';

export function AdminLoginPage() {
  const { lang, user, authReady, isAdmin, adminChecked, signInWithGoogle, signOutUser } = useApp();
  const navigate = useNavigate();

  useEffect(() => {
    if (authReady && adminChecked && user && isAdmin) {
      navigate('/admin', { replace: true });
    }
  }, [adminChecked, authReady, isAdmin, navigate, user]);

  return (
    <div className="max-w-md mx-auto px-4 py-20">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
            {lang === 'ta' ? 'அழைப்பு மட்டுமே · நிர்வாகி' : 'Invite-only · Administration'}
          </p>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {lang === 'ta' ? 'நிர்வாகி உள்நுழைவு' : 'Admin sign-in'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {lang === 'ta'
              ? 'தமிழ்நாடு மற்றும் மத்திய அரசுத் திட்டப் பட்டியலை நிர்வகிக்க அங்கீகரிக்கப்பட்ட Google கணக்கில் உள்நுழையவும்.'
              : 'Sign in with an authorized Google account to add, edit, publish, or remove government welfare schemes.'}
          </p>
        </div>

        {!authReady || (user && !adminChecked) ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {lang === 'ta' ? 'அனுமதி சரிபார்க்கப்படுகிறது...' : 'Checking authorization...'}
          </p>
        ) : user && !isAdmin ? (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200 space-y-1.5 leading-relaxed">
              <p className="font-semibold">
                {lang === 'ta' ? 'நிர்வாகி அணுகல் இல்லை' : 'Admin access required'}
              </p>
              <p>
                {lang === 'ta'
                  ? `${user.email} கணக்கிற்கு நிர்வாகி அனுமதி இல்லை. பொது திட்ட தேடல் மற்றும் சேமித்த பணியிடத்தைத் தொடர்ந்து பயன்படுத்தலாம்.`
                  : `${user.email} is not on the admin allowlist. You can continue using the public Finder, Saved tracker, and Poster Studio.`}
              </p>
              <p className="font-mono text-[11px] pt-1 break-all">UID: {user.uid}</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="flex-1 py-2 px-4 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {lang === 'ta' ? 'வேறு கணக்கில் உள்நுழை' : 'Switch account'}
              </button>
              <Link
                to="/"
                className="flex-1 text-center py-2 px-4 text-sm font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800"
              >
                {pick(UI_COPY.navFinder, lang)}
              </Link>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 transition-colors"
          >
            {lang === 'ta' ? 'Google மூலம் உள்நுழை' : 'Sign in with Google'}
          </button>
        )}

        <p className="text-xs text-slate-500 dark:text-slate-400">
          <Link to="/" className="hover:text-slate-900 dark:hover:text-white hover:underline">
            ← {lang === 'ta' ? 'திட்ட தேடலுக்குத் திரும்பு' : 'Back to Scheme Finder'}
          </Link>
        </p>
      </div>
    </div>
  );
}
