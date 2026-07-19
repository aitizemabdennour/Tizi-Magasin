/*
# Create public storage bucket for store photos

## Overview
Owners upload photos of their stores from their device. We use Supabase Storage
with a public bucket so the public URLs can be referenced in the `stores.photos`
text array and rendered to all visitors.

## Changes
- Create bucket `store-photos` (public).
- Storage RLS policies:
  - SELECT (read): public (anon + authenticated) — anyone can view store photos.
  - INSERT: authenticated users can upload to a path under their own uid.
  - UPDATE / DELETE: authenticated users can manage files under their own uid.
*/

INSERT INTO storage.buckets (id, name, public)
VALUES ('store-photos', 'store-photos', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "store_photos_read_public" ON storage.objects;
CREATE POLICY "store_photos_read_public" ON storage.objects
  FOR SELECT TO anon, authenticated USING (bucket_id = 'store-photos');

DROP POLICY IF EXISTS "store_photos_insert_own" ON storage.objects;
CREATE POLICY "store_photos_insert_own" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'store-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "store_photos_update_own" ON storage.objects;
CREATE POLICY "store_photos_update_own" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'store-photos' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'store-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "store_photos_delete_own" ON storage.objects;
CREATE POLICY "store_photos_delete_own" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'store-photos' AND (storage.foldername(name))[1] = auth.uid()::text);