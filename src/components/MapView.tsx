import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useI18n } from '../i18n/I18nProvider';
import { createCategoryIcon } from '../lib/categories';
import type { StoreWithMeta } from '../types';

interface MapViewProps {
  stores: StoreWithMeta[];
  onMarkerClick: (store: StoreWithMeta) => void;
  fullscreen: boolean;
  onToggleFullscreen: () => void;
  pickMode?: boolean;
  onPick?: (lat: number, lng: number) => void;
  pickPosition?: { lat: number; lng: number } | null;
}

const TZ_CENTER: [number, number] = [36.7182, 4.0541];

export default function MapView({
  stores,
  onMarkerClick,
  fullscreen,
  onToggleFullscreen,
  pickMode = false,
  onPick,
  pickPosition,
}: MapViewProps) {
  const { t } = useI18n();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);
  const pickMarkerRef = useRef<L.Marker | null>(null);
  const onMarkerClickRef = useRef(onMarkerClick);
  const onPickRef = useRef(onPick);
  const pickModeRef = useRef(pickMode);

  onMarkerClickRef.current = onMarkerClick;
  onPickRef.current = onPick;
  pickModeRef.current = pickMode;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, { zoomControl: true }).setView(TZ_CENTER, 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);
    markerLayerRef.current = L.layerGroup().addTo(map);
    map.on('click', (e: L.LeafletMouseEvent) => {
      if (pickModeRef.current && onPickRef.current) {
        onPickRef.current(e.latlng.lat, e.latlng.lng);
      }
    });
    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 200);

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (map) setTimeout(() => map.invalidateSize(), 100);
  }, [fullscreen]);

  useEffect(() => {
    const map = mapRef.current;
    if (map && pickPosition) {
      if (!pickMarkerRef.current) {
        pickMarkerRef.current = L.marker([pickPosition.lat, pickPosition.lng], {
          icon: L.divIcon({
            className: 'tizi-pick-marker',
            html: '<div style="width:24px;height:24px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#2563eb;border:3px solid #fff;box-shadow:0 3px 8px rgba(37,99,235,.5)"></div>',
            iconSize: [24, 24],
            iconAnchor: [12, 24],
          }),
        }).addTo(map);
      } else {
        pickMarkerRef.current.setLatLng([pickPosition.lat, pickPosition.lng]);
      }
    } else if (pickMarkerRef.current) {
      pickMarkerRef.current.remove();
      pickMarkerRef.current = null;
    }
  }, [pickPosition]);

  useEffect(() => {
    const layer = markerLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    stores.forEach((s) => {
      const marker = L.marker([s.latitude, s.longitude], {
        icon: createCategoryIcon(s.category, s.is_open),
      });
      marker.bindPopup(
        `<div style="min-width:180px">
          <div style="font-weight:600;font-size:14px;margin-bottom:2px">${s.name}</div>
          <div style="font-size:12px;color:#64748b;margin-bottom:4px">${t(s.category)}</div>
          <div style="font-size:12px;margin-bottom:6px">
            <span style="display:inline-block;padding:1px 8px;border-radius:999px;font-weight:600;color:#fff;background:${s.is_open ? '#16a34a' : '#dc2626'}">${s.is_open ? t('open') : t('closed')}</span>
            ${s.avg_rating > 0 ? `&nbsp;★ ${s.avg_rating.toFixed(1)} (${s.review_count})` : ''}
          </div>
          <a href="#" data-store-id="${s.id}" style="color:#0284c7;font-size:12px;font-weight:600">${t('description')} →</a>
        </div>`
      );
      marker.on('popupopen', () => {
        const link = document.querySelector(`a[data-store-id="${s.id}"]`);
        link?.addEventListener('click', (ev) => {
          ev.preventDefault();
          onMarkerClickRef.current(s);
        });
      });
      layer.addLayer(marker);
    });
  }, [stores, t]);

  return (
    <div className={`relative ${fullscreen ? 'fixed inset-0 z-50' : 'h-full w-full'}`}>
      <div ref={containerRef} className="absolute inset-0 rounded-none sm:rounded-2xl overflow-hidden" />
      <button
        onClick={onToggleFullscreen}
        className={`absolute top-3 ${fullscreen ? 'end-3' : 'end-3'} z-[1000] glass shadow-soft rounded-xl p-2.5 border border-slate-200/70 hover:bg-white active:scale-95 transition-all`}
        title={fullscreen ? t('exitFullscreen') : t('fullscreen')}
        aria-label={fullscreen ? t('exitFullscreen') : t('fullscreen')}
      >
        {fullscreen ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
          </svg>
        )}
      </button>
    </div>
  );
}
