import { useI18n } from '../i18n/I18nProvider';
import { CATEGORIES } from '../lib/categories';
import type { Category, StoreWithMeta } from '../types';

interface SidebarProps {
  stores: StoreWithMeta[];
  query: string;
  setQuery: (q: string) => void;
  activeCats: Set<Category>;
  toggleCat: (c: Category) => void;
  onlyOpen: boolean;
  setOnlyOpen: (b: boolean) => void;
  onSelect: (s: StoreWithMeta) => void;
}

export default function Sidebar({
  stores, query, setQuery, activeCats, toggleCat, onlyOpen, setOnlyOpen, onSelect,
}: SidebarProps) {
  const { t } = useI18n();

  return (
    <div className="flex flex-col h-full bg-white border-e border-slate-200/70">
      <div className="p-4 border-b border-slate-100">
        <div className="relative">
          <svg className="absolute top-3 start-3.5 w-4 h-4 text-slate-400 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
          </svg>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('search')}
            className="input-field !ps-10"
          />
        </div>
        <button
          type="button"
          onClick={() => setOnlyOpen(!onlyOpen)}
          className={`mt-3 w-full flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium border transition-all duration-200 ${
            onlyOpen
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          <span className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full transition-colors ${onlyOpen ? 'bg-emerald-500' : 'bg-slate-300'}`} />
            {t('openNow')}
          </span>
          <span className={`relative w-9 h-5 rounded-full transition-colors ${onlyOpen ? 'bg-emerald-500' : 'bg-slate-200'}`}>
            <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-all ${onlyOpen ? 'start-4' : 'start-0.5'}`} />
          </span>
        </button>
      </div>

      <div className="px-4 py-3.5 border-b border-slate-100">
        <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2.5">{t('categories')}</p>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => {
            const active = activeCats.has(c.key);
            return (
              <button
                key={c.key}
                onClick={() => toggleCat(c.key)}
                className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-full border transition-all duration-200 active:scale-95 ${
                  active
                    ? 'text-white border-transparent shadow-soft'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
                style={active ? { background: c.color, borderColor: c.color } : undefined}
              >
                <span>{c.icon}</span>
                {t(c.key)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {stores.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full px-4 text-center">
            <span className="text-3xl mb-2 opacity-40">🏪</span>
            <p className="text-sm text-slate-400">{t('noStores')}</p>
          </div>
        ) : (
          <ul className="px-2 py-2 space-y-1">
            {stores.map((s) => {
              const cat = CATEGORIES.find((c) => c.key === s.category);
              return (
                <li key={s.id}>
                  <button
                    onClick={() => onSelect(s)}
                    className="group w-full text-start px-3 py-2.5 rounded-xl hover:bg-slate-50 transition-all duration-200 flex items-start gap-3 active:scale-[0.99]"
                  >
                    <div
                      className="flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center text-lg shadow-sm"
                      style={{ background: (cat?.color ?? '#64748b') + '1a' }}
                    >
                      {cat?.icon ?? '📍'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-slate-900 text-sm truncate group-hover:text-brand-700 transition-colors">{s.name}</p>
                        <span
                          className="text-[10px] font-bold px-1.5 py-0.5 rounded-full text-white shrink-0"
                          style={{ background: s.is_open ? '#16a34a' : '#dc2626' }}
                        >
                          {s.is_open ? t('open') : t('closed')}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 truncate mt-0.5">{t(s.category)}{s.address ? ` · ${s.address}` : ''}</p>
                      {s.avg_rating > 0 && (
                        <p className="text-xs text-amber-600 mt-1 flex items-center gap-1 font-medium">
                          <span className="text-amber-500">★</span> {s.avg_rating.toFixed(1)} · {s.review_count} {t('review')}
                        </p>
                      )}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
