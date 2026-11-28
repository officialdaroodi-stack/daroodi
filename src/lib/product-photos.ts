import type { SupabaseClient } from '@supabase/supabase-js';

const extensions = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
  ['image/gif', 'gif'],
  ['image/avif', 'avif'],
]);
export const PHOTO_ACCEPT = [...extensions.keys()].join(',');
export const PHOTO_HELP = 'JPG, PNG, WebP, GIF or AVIF. Up to 12 MiB per photo.';

export function validateProductPhoto(file: File) {
  if (!extensions.has(file.type)) return 'Choose a JPG, PNG, WebP, GIF or AVIF photo.';
  if (file.size === 0) return 'This file is empty. Choose another photo.';
  if (file.size > 12 * 1024 * 1024) return 'Choose a photo that is 12 MiB or smaller.';
  return null;
}

export async function uploadProductPhoto(client: SupabaseClient, file: File, folder: 'gallery' | 'journal' = 'gallery') {
  const problem = validateProductPhoto(file);
  if (problem) throw new Error(problem);

  const filename = `${crypto.randomUUID()}.${extensions.get(file.type)}`;
  const bucket = client.storage.from('products');
  const { data, error } = await bucket.upload(`${folder}/${filename}`, file);
  if (error) {
    if (/row.level security|unauthorized|forbidden|jwt/i.test(error.message)) {
      throw new Error('Sign in with an account with editing access, then try again.');
    }
    throw new Error('The photo could not be uploaded. Check your connection and try again.');
  }
  return { url: bucket.getPublicUrl(data.path).data.publicUrl, filename };
}
