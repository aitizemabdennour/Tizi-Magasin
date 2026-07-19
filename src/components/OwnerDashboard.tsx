import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useI18n } from '../i18n/I18nProvider';
import { useAuth } from '../auth/AuthContext';
import { CATEGORIES } from '../lib/categories';
import MapView from './MapView';
import type { Product, Store } from '../types';

interface StoreForm {
  name: string;
  description: string;
  phone: string;
  address: string;
  latitude: number;
  longitude: number;
  photos: string[];
  is_open: boolean;
  closing_time: string;
}

const emptyForm: StoreForm = {
  name: '', description: '', phone: '', address: '',
  latitude: 36.7182, longitude: 4.0541, photos: [], is_open: true, closing_time: '',
};

export default function OwnerDashboard() {
  const { t } = useI18n();
  const { profile, session, refreshProfile } = useAuth();
  const [stores, setStores] = useState<Store[]>([]);
  const [editing, setEditing] = useState<Store | null>(null);
  const [form, setForm] = useState<StoreForm>(emptyForm);
  const [products, setProducts] = useState<Product[]>([]);
  const [newProduct, setNewProduct] = useState<{ name: string; price: string; unit: string }>({ name: '', price: '', unit: '' });
  const [extraFields, setExtraFields] = useState<string[]>([]);
  const [extraValues, setExtraValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  const ownerType = (profile?.owner_type ?? 'other') as typeof CATEGORIES[number]['key'];
  const ownerCat = CATEGORIES.find((c) => c.key === ownerType) ?? CATEGORIES[CATEGORIES.length - 1];

  const loadStores = async () => {
    if (!session?.user) return;
    const { data } = await supabase.from('stores').select('*').eq('owner_id', session.user.id).order('created_at', { ascending: false });
    setStores((data as Store[]) ?? []);
  };

  useEffect(() => { loadStores(); }, [session]);

  const startEdit = (s: Store) => {
    setEditing(s);
    setForm({
      name: s.name, description: s.description ?? '', phone: s.phone ?? '',
      address: s.address ?? '', latitude: s.latitude, longitude: s.longitude,
      photos: s.photos ?? [], is_open: s.is_open, closing_time: s.closing_time ?? '',
    });
    supabase.from('products').select('*').eq('store_id', s.id).order('created_at')
      .then(({ data }) => setProducts((data as Product[]) ?? []));
  };

  const startCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setProducts([]);
  };

  const saveStore = async () => {
    if (!session?.user) return;
    setBusy(true); setMsg(null);
    const payload = {
      owner_id: session.user.id,
      name: form.name,
      category: ownerType,
      description: form.description || null,
      phone: form.phone || null,
      address: form.address || null,
      latitude: form.latitude,
      longitude: form.longitude,
      photos: form.photos,
      is_open: form.is_open,
      closing_time: form.closing_time || null,
    };
    try {
      if (editing) {
        const { error } = await supabase.from('stores').update(payload).eq('id', editing.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from('stores').insert(payload).select().single();
        if (error) throw error;
        setEditing(data as Store);
      }
      setMsg(t('save'));
      loadStores();
    } catch (err) {
      setMsg((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const toggleStatus = async (s: Store) => {
    const next = !s.is_open;
    await supabase.from('stores').update({ is_open: next }).eq('id', s.id);
    loadStores();
  };

  const deleteStore = async (s: Store) => {
    if (!confirm(t('confirmDeleteStore'))) return;
    await supabase.from('stores').delete().eq('id', s.id);
    if (editing?.id === s.id) startCreate();
    loadStores();
  };

  const uploadPhotos = async (files: FileList) => {
    if (!session?.user || files.length === 0) return;
    setUploading(true); setMsg(null);
    try {
      const uploaded: string[] = [];
      for (const file of Array.from(files)) {
        const ext = file.name.split('.').pop() ?? 'jpg';
        const path = `${session.user.id}/${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage.from('store-photos').upload(path, file, { upsert: false });
        if (error) throw error;
        const { data } = supabase.storage.from('store-photos').getPublicUrl(path);
        uploaded.push(data.publicUrl);
      }
      setForm({ ...form, photos: [...form.photos, ...uploaded] });
    } catch (err) {
      setMsg((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const removePhoto = (url: string) => {
    setForm({ ...form, photos: form.photos.filter((p) => p !== url) });
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) { setMsg('Geolocation not supported'); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm({ ...form, latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        setLocating(false);
      },
      (err) => { setMsg(err.message); setLocating(false); },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const addProduct = async () => {
    if (!editing || !newProduct.name) return;
    const { data, error } = await supabase.from('products').insert({
      store_id: editing.id,
      name: newProduct.name,
      price: newProduct.price ? parseFloat(newProduct.price) : null,
      unit: newProduct.unit || null,
    }).select().single();
    if (!error && data) {
      setProducts([...products, data as Product]);
      setNewProduct({ name: '', price: '', unit: '' });
      setExtraFields([]);
      setExtraValues({});
    }
  };

  const deleteProduct = async (id: string) => {
    await supabase.from('products').delete().eq('id', id);
    setProducts(products.filter((p) => p.id !== id));
  };

  const addExtraField = () => {
    const name = prompt(t('addField') + ' — ' + t('productName'));
    if (name) setExtraFields([...extraFields, name]);
  };

  const activate = async () => {
    if (!session?.user) return;
    await supabase.from('profiles').update({ is_active: true }).eq('id', session.user.id);
    refreshProfile();
  };

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin bg-slate-50">
      <div className="max-w-5xl mx-auto p-4 sm:p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{t('dashboard')}</h1>
            <p className="text-sm text-slate-500 mt-0.5">{t('myStores')} · <span className="font-medium text-slate-700">{ownerCat.icon} {t(ownerType)}</span></p>
          </div>
          {profile && !profile.is_active && (
            <button onClick={activate} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 text-white text-sm font-semibold shadow-soft hover:bg-amber-600 active:scale-[0.98] transition-all">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
              {t('activate')}
            </button>
          )}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-slate-800">{t('myStores')}</h2>
              <button onClick={startCreate} className="btn-primary !py-2 !px-3">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
                {t('addStore')}
              </button>
            </div>
            <ul className="space-y-2">
              {stores.map((s) => {
                const cat = CATEGORIES.find((c) => c.key === s.category);
                return (
                  <li key={s.id} className="card p-3 flex items-center gap-3 hover:shadow-pop transition-shadow duration-200">
                    <span className="grid place-items-center w-10 h-10 rounded-xl text-lg" style={{ background: (cat?.color ?? '#64748b') + '1a' }}>{cat?.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-900 text-sm truncate">{s.name}</p>
                      <p className="text-xs text-slate-500">{t(s.category)}</p>
                    </div>
                    <button
                      onClick={() => toggleStatus(s)}
                      className={`text-xs font-bold px-2.5 py-1 rounded-full transition-all active:scale-95 ${
                        s.is_open ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' : 'bg-red-100 text-red-700 hover:bg-red-200'
                      }`}
                    >
                      {s.is_open ? t('open') : t('closed')}
                    </button>
                    <button onClick={() => startEdit(s)} className="text-slate-400 hover:text-brand-600 text-sm transition-colors p-1.5 rounded-lg hover:bg-slate-50">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
                    </button>
                    <button onClick={() => deleteStore(s)} className="text-slate-400 hover:text-red-600 text-sm transition-colors p-1.5 rounded-lg hover:bg-red-50">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
                    </button>
                  </li>
                );
              })}
              {stores.length === 0 && (
                <li className="card p-8 text-center">
                  <span className="text-3xl opacity-40 block mb-2">🏪</span>
                  <p className="text-sm text-slate-400">{t('noStores')}</p>
                </li>
              )}
            </ul>
          </div>

          <div className="card p-5">
            <h2 className="font-semibold text-slate-800 mb-4">{editing ? t('editStore') : t('addStore')}</h2>
            <div className="space-y-3">
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t('storeName')} className="input-field" />
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder={t('phone')} className="input-field" />
              <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder={t('description')} rows={2} className="input-field resize-none" />

              {/* Address with geolocation */}
              <div>
                <div className="flex gap-2">
                  <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder={t('address')} className="input-field flex-1" />
                  <button
                    type="button"
                    onClick={useMyLocation}
                    disabled={locating}
                    className="btn-ghost shrink-0 !px-3"
                    title={t('useMyLocation')}
                  >
                    {locating ? (
                      <span className="w-4 h-4 rounded-full border-2 border-slate-300 border-t-brand-600 animate-spin" />
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2" /><circle cx="12" cy="12" r="10" /></svg>
                    )}
                  </button>
                </div>
              </div>

              {/* Photo upload from device */}
              <div>
                <p className="text-xs font-semibold text-slate-600 mb-1.5">{t('photos')}</p>
                <label className="flex flex-col items-center justify-center gap-2 w-full py-6 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 cursor-pointer hover:border-brand-400 hover:bg-brand-50/40 transition-all">
                  {uploading ? (
                    <span className="w-6 h-6 rounded-full border-2 border-slate-300 border-t-brand-600 animate-spin" />
                  ) : (
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-slate-400"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg>
                  )}
                  <span className="text-xs text-slate-500">{uploading ? t('loading') : t('uploadFromDevice')}</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => e.target.files && uploadPhotos(e.target.files)}
                    className="hidden"
                  />
                </label>
                {form.photos.length > 0 && (
                  <div className="grid grid-cols-3 gap-2 mt-2">
                    {form.photos.map((url) => (
                      <div key={url} className="relative group aspect-square rounded-lg overflow-hidden border border-slate-200">
                        <img src={url} alt="" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => removePhoto(url)}
                          className="absolute top-1 end-1 grid place-items-center w-5 h-5 rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100 transition"
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <input type="time" value={form.closing_time} onChange={(e) => setForm({ ...form, closing_time: e.target.value })} className="input-field" />
                <label className="flex items-center justify-center gap-2 text-sm font-medium text-slate-700 bg-slate-50 rounded-xl border border-slate-200 px-3 cursor-pointer">
                  <input type="checkbox" checked={form.is_open} onChange={(e) => setForm({ ...form, is_open: e.target.checked })} className="w-4 h-4 accent-emerald-600" />
                  {form.is_open ? t('open') : t('closed')}
                </label>
              </div>

              {/* Map with pick marker */}
              <div className="h-56 rounded-xl overflow-hidden border border-slate-200">
                <MapView
                  stores={[]}
                  onMarkerClick={() => {}}
                  fullscreen={false}
                  onToggleFullscreen={() => {}}
                  pickMode
                  pickPosition={{ lat: form.latitude, lng: form.longitude }}
                  onPick={(lat, lng) => setForm({ ...form, latitude: lat, longitude: lng })}
                />
              </div>
              <p className="text-xs text-slate-400">{t('selectOnMap')} — <span className="font-mono text-slate-500">{form.latitude.toFixed(4)}, {form.longitude.toFixed(4)}</span></p>
              {msg && <p className="text-sm text-emerald-600 bg-emerald-50 rounded-xl px-3 py-2 border border-emerald-100">{msg}</p>}
              <button onClick={saveStore} disabled={busy || !form.name} className="btn-primary w-full">
                {busy ? t('loading') : t('save')}
              </button>
            </div>

            {editing && (
              <div className="mt-6 border-t border-slate-100 pt-5">
                <h3 className="font-semibold text-slate-800 mb-3">{t('manageProducts')}</h3>
                <ul className="space-y-1.5 mb-3">
                  {products.map((p) => (
                    <li key={p.id} className="flex items-center gap-2 text-sm bg-slate-50 rounded-xl px-3 py-2 border border-slate-100">
                      <span className="flex-1 font-medium text-slate-800">{p.name}</span>
                      {p.price != null && <span className="text-slate-500">{p.price}{p.unit ? `/${p.unit}` : ''}</span>}
                      <button onClick={() => deleteProduct(p.id)} className="text-slate-400 hover:text-red-600 transition-colors p-1 rounded">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                      </button>
                    </li>
                  ))}
                  {products.length === 0 && <li className="text-sm text-slate-400 py-2">{t('noProducts')}</li>}
                </ul>
                <div className="grid grid-cols-3 gap-2">
                  <input value={newProduct.name} onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })} placeholder={t('productName')} className="input-field !py-2 !px-2.5 !text-sm" />
                  <input value={newProduct.price} onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })} placeholder={t('price')} className="input-field !py-2 !px-2.5 !text-sm" />
                  <input value={newProduct.unit} onChange={(e) => setNewProduct({ ...newProduct, unit: e.target.value })} placeholder={t('unit')} className="input-field !py-2 !px-2.5 !text-sm" />
                </div>
                {extraFields.map((f) => (
                  <input key={f} value={extraValues[f] ?? ''} onChange={(e) => setExtraValues({ ...extraValues, [f]: e.target.value })} placeholder={f} className="input-field mt-2 !py-2 !text-sm" />
                ))}
                <div className="flex gap-2 mt-3">
                  <button onClick={addExtraField} className="btn-ghost !py-2 !px-3 !text-xs">+ {t('addField')}</button>
                  <button onClick={addProduct} disabled={!newProduct.name} className="btn-primary !py-2 !px-3 !text-xs">+ {t('addProduct')}</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
