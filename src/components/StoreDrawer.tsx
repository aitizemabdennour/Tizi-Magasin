import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useI18n } from '../i18n/I18nProvider';
import { useAuth } from '../auth/AuthContext';
import { CATEGORIES } from '../lib/categories';
import type { StoreWithMeta, Review } from '../types';

interface StoreDrawerProps {
  store: StoreWithMeta | null;
  onClose: () => void;
  onReviewChange: () => void;
}

export default function StoreDrawer({ store, onClose, onReviewChange }: StoreDrawerProps) {
  const { t } = useI18n();
  const { session, profile } = useAuth();
  const [myRating, setMyRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [existing, setExisting] = useState<Review | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!store || !session?.user) { setExisting(null); return; }
    supabase.from('reviews')
      .select('*').eq('store_id', store.id).eq('client_id', session.user.id).maybeSingle()
      .then(({ data }) => {
        setExisting(data as Review | null);
        if (data) { setMyRating(data.rating); setComment(data.comment ?? ''); }
        else { setMyRating(0); setComment(''); }
      });
  }, [store, session]);

  if (!store) return null;
  const cat = CATEGORIES.find((c) => c.key === store.category);

  const submit = async () => {
    if (!session?.user || myRating === 0) return;
    setSubmitting(true);
    setMsg(null);
    try {
      if (existing) {
        const { error } = await supabase.from('reviews')
          .update({ rating: myRating, comment }).eq('id', existing.id);
        if (error) throw error;
        setMsg(t('reviewUpdated'));
      } else {
        const { error } = await supabase.from('reviews').insert({
          store_id: store.id, client_id: session.user.id, rating: myRating, comment,
        });
        if (error) throw error;
        setMsg(t('reviewSubmitted'));
      }
      onReviewChange();
    } catch (err) {
      setMsg((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const isClient = profile?.role === 'client';

  return (
    <div className="fixed inset-0 z-[1200] flex justify-end animate-fade-in">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md h-full bg-white shadow-pop flex flex-col animate-slide-in">
        <div className="relative">
          {store.photos[0] ? (
            <img src={store.photos[0]} alt={store.name} className="w-full h-48 object-cover" />
          ) : (
            <div className="w-full h-48 bg-gradient-to-br from-brand-100 via-slate-100 to-emerald-100 flex items-center justify-center text-5xl">
              {cat?.icon ?? '📍'}
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-white to-transparent" />
          <button
            onClick={onClose}
            className="absolute top-3 end-3 grid place-items-center w-9 h-9 glass rounded-full shadow-soft border border-slate-200/70 hover:bg-white active:scale-90 transition"
            aria-label={t('close')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
          <span
            className="absolute top-3 start-3 text-xs font-bold px-2.5 py-1 rounded-full text-white shadow-soft"
            style={{ background: store.is_open ? '#16a34a' : '#dc2626' }}
          >
            {store.is_open ? t('open') : t('closed')}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-thin p-5 space-y-5">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">{store.name}</h2>
            <p className="text-sm text-slate-500 flex items-center gap-1.5 mt-1">
              <span>{cat?.icon}</span>{t(store.category)}{store.address ? ` · ${store.address}` : ''}
            </p>
            {store.avg_rating > 0 && (
              <div className="inline-flex items-center gap-1.5 mt-2 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200">
                <span className="text-amber-500 text-sm">★</span>
                <span className="text-sm font-semibold text-amber-700">{store.avg_rating.toFixed(1)}</span>
                <span className="text-xs text-amber-600">· {store.review_count} {t('review')}</span>
              </div>
            )}
          </div>

          {store.description && (
            <div>
              <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">{t('description')}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{store.description}</p>
            </div>
          )}

          {store.closing_time && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-600">
              <span>🕐</span>{t('closingTime')}: <span className="font-semibold text-slate-800">{store.closing_time}</span>
            </div>
          )}

          {store.products.length > 0 && (
            <div>
              <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">{t('products')}</h3>
              <ul className="grid grid-cols-2 gap-2">
                {store.products.map((p) => (
                  <li key={p.id} className="bg-slate-50 rounded-xl px-3 py-2.5 text-sm border border-slate-100">
                    <span className="font-medium text-slate-800">{p.name}</span>
                    {p.price != null && (
                      <span className="text-slate-500"> · {p.price}{p.unit ? `/${p.unit}` : ''}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex gap-2">
            {store.phone && (
              <a
                href={`tel:${store.phone}`}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold shadow-soft hover:bg-emerald-700 active:scale-[0.98] transition-all"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
                {t('call')}
              </a>
            )}
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${store.latitude},${store.longitude}`}
              target="_blank"
              rel="noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold shadow-soft hover:bg-brand-700 active:scale-[0.98] transition-all"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="3 11 22 2 13 21 11 13 3 11" /></svg>
              {t('directions')}
            </a>
          </div>

          <div>
            <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">{t('reviews')}</h3>
            {store.reviews.length === 0 ? (
              <p className="text-sm text-slate-400">{t('noReviews')}</p>
            ) : (
              <ul className="space-y-2.5">
                {store.reviews.map((r) => (
                  <li key={r.id} className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-slate-800">
                        {(Array.isArray(r.profile) ? r.profile[0]?.display_name : r.profile?.display_name) ?? '—'}
                      </span>
                      <span className="text-amber-500 text-xs">{'★'.repeat(r.rating)}<span className="text-slate-300">{'★'.repeat(5 - r.rating)}</span></span>
                    </div>
                    {r.comment && <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{r.comment}</p>}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {isClient && (
            <div className="border-t border-slate-100 pt-4">
              <h3 className="text-sm font-semibold text-slate-700 mb-2">{t('rateThisStore')}</h3>
              <div className="flex gap-1 mb-3">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onMouseEnter={() => setHover(n)}
                    onMouseLeave={() => setHover(0)}
                    onClick={() => setMyRating(n)}
                    className="text-2xl transition-transform hover:scale-110 active:scale-90"
                    style={{ color: (hover || myRating) >= n ? '#f59e0b' : '#cbd5e1' }}
                    aria-label={`${n}`}
                  >
                    ★
                  </button>
                ))}
              </div>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={t('yourComment')}
                rows={3}
                className="input-field"
              />
              {msg && <p className="text-sm text-emerald-600 mt-2 bg-emerald-50 rounded-lg px-3 py-2">{msg}</p>}
              <button
                onClick={submit}
                disabled={submitting || myRating === 0}
                className="btn-primary mt-2 w-full"
              >
                {existing ? t('updateReview') : t('submitReview')}
              </button>
            </div>
          )}
          {!session && (
            <p className="text-sm text-slate-400 border-t border-slate-100 pt-4 text-center">{t('loginToReview')}</p>
          )}
        </div>
      </div>
    </div>
  );
}
