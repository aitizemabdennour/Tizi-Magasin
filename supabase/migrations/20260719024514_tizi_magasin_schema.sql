/*
# Tizi-Magasin: stores, products, reviews, profiles

## Overview
Tizi-Magasin is a mapped directory of shops for the Tizi Ouzou wilaya. Visitors
browse stores on a Leaflet map; clients sign up to rate/comment; owners sign up
with a role (baker, mechanic, etc.) and manage their store, dynamic products,
closing time, and open/closed status.

## New Tables
1. `profiles`
   - Extends `auth.users`. Holds the public identity + role.
   - `id` (uuid, PK, references auth.users ON DELETE CASCADE)
   - `role` text NOT NULL CHECK in ('client','owner')
   - `owner_type` text nullable (e.g. 'baker','mechanic') for owners
   - `display_name` text NOT NULL
   - `phone` text nullable
   - `is_active` boolean default false (owner activation via email link)
   - `created_at` timestamptz default now()

2. `stores`
   - A commerce owned by a profile.
   - `id` uuid PK
   - `owner_id` uuid NOT NULL DEFAULT auth.uid() references profiles(id) ON DELETE CASCADE
   - `name` text NOT NULL
   - `description` text
   - `category` text NOT NULL (e.g. 'bakery','barber','grocery','pharmacy','mechanic','cafe','restaurant','electronics')
   - `phone` text
   - `address` text
   - `latitude` double precision NOT NULL
   - `longitude` double precision NOT NULL
   - `photos` text[] default '{}'
   - `is_open` boolean default true
   - `closing_time` text (HH:mm) nullable
   - `created_at` timestamptz default now()
   - `updated_at` timestamptz default now()

3. `products`
   - Dynamic products belonging to a store (owner adds fields on the fly).
   - `id` uuid PK
   - `store_id` uuid NOT NULL references stores(id) ON DELETE CASCADE
   - `name` text NOT NULL
   - `price` numeric(10,2) nullable
   - `unit` text nullable (e.g. 'kg','unit','L')
   - `created_at` timestamptz default now()

4. `reviews`
   - Client ratings + comments on a store.
   - `id` uuid PK
   - `store_id` uuid NOT NULL references stores(id) ON DELETE CASCADE
   - `client_id` uuid NOT NULL DEFAULT auth.uid() references profiles(id) ON DELETE CASCADE
   - `rating` integer NOT NULL CHECK (rating BETWEEN 1 AND 5)
   - `comment` text
   - `created_at` timestamptz default now()
   - UNIQUE (store_id, client_id) -- one review per client per store

## Security (RLS)
- `profiles`: a user can read all profiles (for review author names) and
  insert/update only their own row.
- `stores`: anyone (anon + authenticated) can SELECT (public directory);
  only the owner can INSERT/UPDATE/DELETE their stores.
- `products`: anyone can SELECT; only the owner of the parent store can
  INSERT/UPDATE/DELETE (checked via EXISTS on stores.owner_id).
- `reviews`: anyone can SELECT; only authenticated clients can INSERT/UPDATE/DELETE
  their own reviews.

## Notes
- Owner `user_id` columns default to `auth.uid()` so client inserts that omit
  the owner still satisfy WITH CHECK policies.
- Email confirmation stays OFF; owner activation is modeled via `profiles.is_active`
  (toggled through an email-link flow handled client-side).
*/

-- profiles
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('client','owner')),
  owner_type text,
  display_name text NOT NULL,
  phone text,
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_all" ON profiles;
CREATE POLICY "profiles_select_all" ON profiles
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "profiles_insert_own" ON profiles;
CREATE POLICY "profiles_insert_own" ON profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own" ON profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- stores
CREATE TABLE IF NOT EXISTS stores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  category text NOT NULL,
  phone text,
  address text,
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  photos text[] NOT NULL DEFAULT '{}',
  is_open boolean NOT NULL DEFAULT true,
  closing_time text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE stores ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS stores_category_idx ON stores(category);
CREATE INDEX IF NOT EXISTS stores_owner_idx ON stores(owner_id);

DROP POLICY IF EXISTS "stores_select_public" ON stores;
CREATE POLICY "stores_select_public" ON stores
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "stores_insert_own" ON stores;
CREATE POLICY "stores_insert_own" ON stores
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "stores_update_own" ON stores;
CREATE POLICY "stores_update_own" ON stores
  FOR UPDATE TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "stores_delete_own" ON stores;
CREATE POLICY "stores_delete_own" ON stores
  FOR DELETE TO authenticated USING (auth.uid() = owner_id);

-- products
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  name text NOT NULL,
  price numeric(10,2),
  unit text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS products_store_idx ON products(store_id);

DROP POLICY IF EXISTS "products_select_public" ON products;
CREATE POLICY "products_select_public" ON products
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "products_insert_owner" ON products;
CREATE POLICY "products_insert_owner" ON products
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM stores s WHERE s.id = store_id AND s.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "products_update_owner" ON products;
CREATE POLICY "products_update_owner" ON products
  FOR UPDATE TO authenticated USING (
    EXISTS (SELECT 1 FROM stores s WHERE s.id = products.store_id AND s.owner_id = auth.uid())
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM stores s WHERE s.id = products.store_id AND s.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "products_delete_owner" ON products;
CREATE POLICY "products_delete_owner" ON products
  FOR DELETE TO authenticated USING (
    EXISTS (SELECT 1 FROM stores s WHERE s.id = products.store_id AND s.owner_id = auth.uid())
  );

-- reviews
CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  client_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (store_id, client_id)
);
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS reviews_store_idx ON reviews(store_id);

DROP POLICY IF EXISTS "reviews_select_public" ON reviews;
CREATE POLICY "reviews_select_public" ON reviews
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "reviews_insert_own" ON reviews;
CREATE POLICY "reviews_insert_own" ON reviews
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = client_id);

DROP POLICY IF EXISTS "reviews_update_own" ON reviews;
CREATE POLICY "reviews_update_own" ON reviews
  FOR UPDATE TO authenticated USING (auth.uid() = client_id) WITH CHECK (auth.uid() = client_id);

DROP POLICY IF EXISTS "reviews_delete_own" ON reviews;
CREATE POLICY "reviews_delete_own" ON reviews
  FOR DELETE TO authenticated USING (auth.uid() = client_id);

-- updated_at trigger for stores
CREATE OR REPLACE FUNCTION tizi_set_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS stores_updated_at ON stores;
CREATE TRIGGER stores_updated_at
  BEFORE UPDATE ON stores
  FOR EACH ROW EXECUTE FUNCTION tizi_set_updated_at();