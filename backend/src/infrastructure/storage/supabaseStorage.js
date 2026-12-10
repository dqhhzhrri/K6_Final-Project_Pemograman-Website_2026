import { createClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';
import path from 'node:path';
import { HttpError } from '../../presentation/utils/httpError.js';

let supabaseClient = null;

function getSupabase() {
  if (supabaseClient) return supabaseClient;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    return null;
  }
  supabaseClient = createClient(url, key, { auth: { persistSession: false } });
  return supabaseClient;
}

/**
 * Helper upload gambar ke Supabase Storage (dipakai bersama Dev 1 untuk avatar & Dev 2 untuk bukti bayar).
 * Fallback ke data URL base64 jika kredensial Supabase belum diisi pada environment lokal.
 */
export async function uploadImageToStorage({
  bucket,
  folder = 'uploads',
  file,
  maxSizeMB = 2,
}) {
  if (!file) {
    throw new HttpError(400, 'File gambar wajib dikirim.');
  }
  if (!file.mimetype?.startsWith('image/')) {
    throw new HttpError(400, 'Hanya file gambar (JPG, PNG, WEBP) yang diperbolehkan.');
  }
  const maxBytes = maxSizeMB * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new HttpError(400, `Ukuran file maksimal ${maxSizeMB} MB.`);
  }

  const supabase = getSupabase();
  if (!supabase) {
    // Fallback aman saat dev lokal sebelum env Supabase diisi
    const base64 = file.buffer.toString('base64');
    return {
      url: `data:${file.mimetype};base64,${base64}`,
      path: null,
      storage: 'inline-fallback',
    };
  }

  const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
  const filePath = `${folder}/${Date.now()}-${crypto.randomUUID()}${ext}`;

  const { error } = await supabase.storage
    .from(bucket)
    .upload(filePath, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

  if (error) {
    throw new HttpError(502, `Gagal mengunggah file ke Supabase Storage: ${error.message}`);
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
  return {
    url: data.publicUrl,
    path: filePath,
    storage: 'supabase',
  };
}

export async function deleteFromStorage({ bucket, fileUrl }) {
  const supabase = getSupabase();
  if (!supabase || !fileUrl || fileUrl.startsWith('data:')) return;

  const marker = `/storage/v1/object/public/${bucket}/`;
  const idx = fileUrl.indexOf(marker);
  if (idx === -1) return;

  const filePath = decodeURIComponent(fileUrl.slice(idx + marker.length));
  await supabase.storage.from(bucket).remove([filePath]);
}
