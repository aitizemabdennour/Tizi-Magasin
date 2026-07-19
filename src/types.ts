export type Role = 'client' | 'owner';

export interface Profile {
  id: string;
  role: Role;
  owner_type: string | null;
  display_name: string;
  phone: string | null;
  is_active: boolean;
  created_at: string;
}

export type Category =
  | 'bakery'
  | 'barber'
  | 'grocery'
  | 'pharmacy'
  | 'mechanic'
  | 'cafe'
  | 'restaurant'
  | 'electronics'
  | 'clothing'
  | 'other';

export interface Store {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  category: Category;
  phone: string | null;
  address: string | null;
  latitude: number;
  longitude: number;
  photos: string[];
  is_open: boolean;
  closing_time: string | null;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  store_id: string;
  name: string;
  price: number | null;
  unit: string | null;
  created_at: string;
}

export interface Review {
  id: string;
  store_id: string;
  client_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  profile?: Pick<Profile, 'display_name'> | Pick<Profile, 'display_name'>[] | null;
}

export interface StoreWithMeta extends Store {
  products: Product[];
  reviews: Review[];
  avg_rating: number;
  review_count: number;
}

export type Lang = 'fr' | 'ar' | 'en';
