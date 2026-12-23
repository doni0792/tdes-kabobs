-- TDES v2.1: materi terlindungi.
-- Bucket "materials" hanya menerima PDF, video, dan gambar (dibuka di viewer aman TDES).
-- Bucket tetap PRIVAT: file hanya bisa dibuka lewat URL bertanda tangan berumur pendek dari server.
update storage.buckets
   set public = false,
       allowed_mime_types = array['application/pdf','video/mp4','video/webm','video/quicktime','video/x-m4v',
                                  'image/png','image/jpeg','image/webp']
 where id = 'materials';
