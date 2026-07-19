import { useMemo, useState } from 'react';
import { I18nProvider, useI18n } from './i18n/I18nProvider';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { useStores } from './lib/useStores';
import AuthForm from './auth/AuthForm';
import MapView from './components/MapView';
import Sidebar from './components/Sidebar';
import StoreDrawer from './components/StoreDrawer';
import OwnerDashboard from './components/OwnerDashboard';
import type { Category, Lang, StoreWithMeta } from './types';

function Shell() {
  const { session, profile, loading } = useAuth();
  const { t, lang, setLang } = useI18n();
  const { stores, loading: storesLoading, error, refresh } = useStores();
  const [query, setQuery] = useState('');
  const [activeCats, setActiveCats] = useState<Set<Category>>(new Set());
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [selected, setSelected] = useState<StoreWithMeta | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  const { signOut } = useAuth();

  const toggleCat = (c: Category) => {
    const next = new Set(activeCats);
    if (next.has(c)) next.delete(c); else next.add(c);
    setActiveCats(next);
  };

  const filtered = useMemo(() => stores.filter((s) => {
    if (onlyOpen && !s.is_open) return false;
    if (activeCats.size > 0 && !activeCats.has(s.category)) return false;
    if (query) {
      const q = query.toLowerCase();
      if (!s.name.toLowerCase().includes(q) && !(s.address ?? '').toLowerCase().includes(q)) return false;
    }
    return true;
  }), [stores, onlyOpen, activeCats, query]);

  if (loading) return (
    <div className="h-screen flex flex-col items-center justify-center gap-3 bg-slate-50">
      <div className="w-10 h-10 rounded-full border-[3px] border-brand-200 border-t-brand-600 animate-spin" />
      <p className="text-sm text-slate-400">Loading…</p>
    </div>
  );

  // Owners see only their dashboard.
  if (session && profile?.role === 'owner') {
    return (
      <div className="flex flex-col h-screen">
        <header className="glass flex items-center justify-between px-4 sm:px-6 h-16 border-b border-slate-200/70 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="grid place-items-center w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white text-lg shadow-soft">🗺️</span>
            <div className="leading-tight">
              <p className="font-bold text-slate-900 text-sm tracking-tight">{t('appTitle')}</p>
              <p className="text-[11px] text-slate-500 hidden sm:block">{t('appTagline')}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <select value={lang} onChange={(e) => setLang(e.target.value as Lang)} className="text-sm border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white shadow-sm outline-none focus:border-brand-500" aria-label={t('language')}>
              <option value="fr">FR</option>
              <option value="ar">ع</option>
              <option value="en">EN</option>
            </select>
            <span className="text-sm text-slate-600 hidden sm:inline">{t('welcome')}, <span className="font-semibold text-slate-800">{profile.display_name}</span></span>
            <button onClick={signOut} className="btn-ghost !py-1.5 !px-3">{t('logout')}</button>
          </div>
        </header>
        <OwnerDashboard />
      </div>
    );
  }

  // Everyone else (visitors + clients) sees the map as the home page.
  return (
    <div className="flex flex-col h-screen">
      <header className="glass flex items-center justify-between px-4 sm:px-6 h-16 border-b border-slate-200/70 shrink-0 z-[1001]">
        <div className="flex items-center gap-2.5">
          <span className="grid place-items-center w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white text-lg shadow-soft">🗺️</span>
          <div className="leading-tight">
            <p className="font-bold text-slate-900 text-sm tracking-tight">{t('appTitle')}</p>
            <p className="text-[11px] text-slate-500 hidden sm:block">{t('appTagline')}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <select value={lang} onChange={(e) => setLang(e.target.value as Lang)} className="text-sm border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white shadow-sm outline-none focus:border-brand-500" aria-label={t('language')}>
            <option value="fr">FR</option>
            <option value="ar">ع</option>
            <option value="en">EN</option>
          </select>
          {session ? (
            <>
              <span className="text-sm text-slate-600 hidden sm:inline">{t('welcome')}, <span className="font-semibold text-slate-800">{profile?.display_name}</span></span>
              <button onClick={signOut} className="btn-ghost !py-1.5 !px-3">{t('logout')}</button>
            </>
          ) : (
            <button onClick={() => setAuthOpen(true)} className="btn-primary !py-1.5 !px-4">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" /><polyline points="10 17 15 12 10 7" /><line x1="15" y1="12" x2="3" y2="12" /></svg>
              {t('login')}
            </button>
          )}
        </div>
      </header>

      <div className="flex flex-1 min-h-0 relative">
        <aside className="hidden md:block w-80 shrink-0">
          <Sidebar stores={filtered} query={query} setQuery={setQuery} activeCats={activeCats} toggleCat={toggleCat} onlyOpen={onlyOpen} setOnlyOpen={setOnlyOpen} onSelect={(s) => setSelected(s)} />
        </aside>

        <button onClick={() => setSidebarOpen(true)} className="md:hidden absolute top-3 start-3 z-[1000] glass shadow-soft rounded-xl p-2.5 border border-slate-200/70 active:scale-95 transition" aria-label={t('filters')}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="4" y1="6" x2="20" y2="6" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="18" x2="20" y2="18" /></svg>
        </button>

        {sidebarOpen && (
          <div className="md:hidden absolute inset-0 z-[1100]">
            <div className="absolute inset-0 bg-black/40" onClick={() => setSidebarOpen(false)} />
            <aside className="absolute top-0 start-0 bottom-0 w-80 max-w-[85%] bg-white shadow-pop animate-slide-in">
              <Sidebar stores={filtered} query={query} setQuery={setQuery} activeCats={activeCats} toggleCat={toggleCat} onlyOpen={onlyOpen} setOnlyOpen={setOnlyOpen} onSelect={(s) => { setSelected(s); setSidebarOpen(false); }} />
            </aside>
          </div>
        )}

        <main className="flex-1 min-w-0 p-2 sm:p-3">
          {storesLoading ? (
            <div className="h-full flex items-center justify-center text-slate-400">{t('loading')}</div>
          ) : error ? (
            <div className="h-full flex items-center justify-center text-red-500">{t('error')}: {error}</div>
          ) : (
            <MapView stores={filtered} onMarkerClick={(s) => setSelected(s)} fullscreen={fullscreen} onToggleFullscreen={() => setFullscreen((f) => !f)} />
          )}
        </main>
      </div>

      <StoreDrawer store={selected} onClose={() => setSelected(null)} onReviewChange={refresh} />

      {authOpen && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 animate-fade-in">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setAuthOpen(false)} />
          <div className="relative w-full max-w-md animate-scale-in">
            <button
              onClick={() => setAuthOpen(false)}
              className="absolute -top-3 -end-3 z-10 grid place-items-center w-9 h-9 bg-white rounded-full shadow-pop border border-slate-200 hover:bg-slate-50 active:scale-90 transition"
              aria-label={t('close')}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
            </button>
            <AuthForm />
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <AuthProvider>
        <Shell />
      </AuthProvider>
    </I18nProvider>
  );
}
