import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import type { Store, Product, Review, StoreWithMeta } from '../types';

export function useStores() {
  const [stores, setStores] = useState<StoreWithMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data: storeRows, error: e1 } = await supabase
        .from('stores').select('*').order('created_at', { ascending: false });
      if (e1) throw e1;
      if (!storeRows || storeRows.length === 0) {
        setStores([]);
        return;
      }
      const storeIds = storeRows.map((s) => s.id);
      const [{ data: products }, { data: reviews }] = await Promise.all([
        supabase.from('products').select('*').in('store_id', storeIds),
        supabase.from('reviews')
          .select('id,store_id,client_id,rating,comment,created_at,profile:profiles(display_name)')
          .in('store_id', storeIds),
      ]);

      const byStore = (storeRows as Store[]).map((s) => {
        const sProducts = (products ?? []).filter((p) => p.store_id === s.id) as Product[];
        const rawReviews = (reviews ?? []).filter((r) => r.store_id === s.id) as unknown as Review[];
        const sReviews: Review[] = rawReviews.map((r) => ({
          ...r,
          profile: Array.isArray(r.profile) ? r.profile[0] ?? null : r.profile,
        }));
        const avg = sReviews.length
          ? sReviews.reduce((sum, r) => sum + r.rating, 0) / sReviews.length
          : 0;
        return {
          ...s,
          products: sProducts,
          reviews: sReviews,
          avg_rating: avg,
          review_count: sReviews.length,
        } as StoreWithMeta;
      });
      setStores(byStore);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  return { stores, loading, error, refresh };
}
