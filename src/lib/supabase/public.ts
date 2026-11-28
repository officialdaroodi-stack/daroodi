import { createClient } from '@supabase/supabase-js';

// Public exports always use visitor permissions, including when an editor opens the URL.
export function publicStoreClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } });
}
