-- Storefront videos can be uploaded from the owner's device: any video/* format, up to 50 MB.
-- Only the media bucket's allowed types and size change. No table or policy changes.
update storage.buckets
  set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/*'],
      file_size_limit = 52428800
  where id = 'restore-media';
