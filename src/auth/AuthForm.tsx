import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useI18n } from '../i18n/I18nProvider';
import type { Role, Lang } from '../types';
import { CATEGORIES } from '../lib/categories';

const OWNER_TYPES = CATEGORIES.map((c) => c.key);

export default function AuthForm() {
  const { t, lang, setLang } = useI18n();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<Role>('client');
  const [ownerType, setOwnerType] = useState<typeof OWNER_TYPES[number]>('bakery');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
              emailRedirectTo: window.location.origin
            }
          });
        if (error) throw error;
        if (data.user) {
          await supabase.from('profiles').insert({
            id: data.user.id,
            role,
            owner_type: role === 'owner' ? ownerType : null,
            display_name: displayName,
            phone: phone || null,
            is_active: role === 'client',
          });
        }
        setInfo(t('activationSent'));
        setMode('signin');
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="w-full">
      <div className="w-full max-w-md mx-auto bg-white rounded-3xl shadow-pop border border-slate-200/80 p-6 sm:p-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <span className="grid place-items-center w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white text-lg shadow-soft">🗺️</span>
            <div className="leading-tight">
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">{t('appTitle')}</h1>
              <p className="text-xs text-slate-500">{t('appTagline')}</p>
            </div>
          </div>
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value as Lang)}
            className="text-sm border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white shadow-sm outline-none focus:border-brand-500"
            aria-label={t('language')}
          >
            <option value="fr">FR</option>
            <option value="ar">ع</option>
            <option value="en">EN</option>
          </select>
        </div>

        <div className="flex gap-1 mb-6 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setMode('signin')}
            className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${
              mode === 'signin' ? 'bg-white text-slate-900 shadow-soft' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {t('login')}
          </button>
          <button
            type="button"
            onClick={() => setMode('signup')}
            className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${
              mode === 'signup' ? 'bg-white text-slate-900 shadow-soft' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {t('signup')}
          </button>
        </div>

        <form onSubmit={submit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">{t('displayName')}</label>
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                className="input-field"
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">{t('email')}</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">{t('password')}</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              className="input-field"
            />
          </div>
          {mode === 'signup' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">{t('phone')}</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">{t('role')}</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('client')}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-all duration-200 active:scale-[0.98] ${
                      role === 'client' ? 'bg-brand-600 text-white border-brand-600 shadow-soft' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {t('client')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('owner')}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-all duration-200 active:scale-[0.98] ${
                      role === 'owner' ? 'bg-brand-600 text-white border-brand-600 shadow-soft' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {t('owner')}
                  </button>
                </div>
              </div>
              {role === 'owner' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">{t('ownerType')}</label>
                  <select
                    value={ownerType}
                    onChange={(e) => setOwnerType(e.target.value as typeof OWNER_TYPES[number])}
                    className="input-field"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.key} value={c.key}>{t(c.key)}</option>
                    ))}
                  </select>
                </div>
              )}
            </>
          )}
          {error && <p className="text-sm text-red-600 bg-red-50 rounded-xl px-3 py-2 border border-red-100">{error}</p>}
          {info && <p className="text-sm text-emerald-700 bg-emerald-50 rounded-xl px-3 py-2 border border-emerald-100">{info}</p>}
          <button
            type="submit"
            disabled={busy}
            className="btn-primary w-full"
          >
            {busy ? t('loading') : mode === 'signin' ? t('signIn') : t('signUp')}
          </button>
        </form>

        <button
          type="button"
          onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
          className="w-full mt-4 text-sm text-brand-600 hover:text-brand-700 font-medium hover:underline transition"
        >
          {mode === 'signin' ? t('noAccount') : t('haveAccount')}
        </button>
      </div>
    </div>
  );
}
