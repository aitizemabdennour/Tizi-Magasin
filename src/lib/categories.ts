import type { Category } from '../types';
import L from 'leaflet';

export interface CategoryConfig {
  key: Category;
  icon: string; // emoji glyph used inside the marker
  color: string;
}

export const CATEGORIES: CategoryConfig[] = [
  { key: 'bakery', icon: '🥖', color: '#d97706' },
  { key: 'barber', icon: '✂️', color: '#0ea5e9' },
  { key: 'grocery', icon: '🧺', color: '#16a34a' },
  { key: 'pharmacy', icon: '💊', color: '#dc2626' },
  { key: 'mechanic', icon: '🔧', color: '#475569' },
  { key: 'cafe', icon: '☕', color: '#a16207' },
  { key: 'restaurant', icon: '🍽️', color: '#e11d48' },
  { key: 'electronics', icon: '📱', color: '#7c3aed' },
  { key: 'clothing', icon: '👕', color: '#0891b2' },
  { key: 'other', icon: '📍', color: '#64748b' },
];

export const CATEGORY_MAP: Record<Category, CategoryConfig> = CATEGORIES.reduce(
  (acc, c) => ({ ...acc, [c.key]: c }),
  {} as Record<Category, CategoryConfig>
);

export function createCategoryIcon(category: Category, isOpen: boolean): L.DivIcon {
  const cfg = CATEGORY_MAP[category] ?? CATEGORY_MAP.other;
  const opacity = isOpen ? 1 : 0.45;
  const grayscale = isOpen ? 0 : 1;
  return L.divIcon({
    className: 'tizi-marker',
    html: `
      <div style="
        background:${cfg.color};
        opacity:${opacity};
        filter:saturate(${grayscale});
        width:34px;height:34px;border-radius:50% 50% 50% 0;
        transform:rotate(-45deg);
        border:2px solid #fff;
        box-shadow:0 3px 6px rgba(0,0,0,.3);
        display:flex;align-items:center;justify-content:center;
      ">
        <span style="transform:rotate(45deg);font-size:16px;line-height:1;">${cfg.icon}</span>
      </div>
    `,
    iconSize: [34, 34],
    iconAnchor: [17, 34],
    popupAnchor: [0, -32],
  });
}
