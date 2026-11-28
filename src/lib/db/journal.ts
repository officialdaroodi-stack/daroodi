import { createClient } from '@/lib/supabase/client';
import { JournalPost } from '@/lib/types';

export async function getJournalPosts(includeDrafts = false): Promise<JournalPost[]> {
  const supabase = createClient();
  let query = supabase.from('journal_posts').select('*');
  if (!includeDrafts) query = query.eq('status', 'published');
  const { data, error } = await query
    .order('published_at', { ascending: false });
  if (error) throw error;
  return (data || []) as unknown as JournalPost[];
}

export async function getJournalPostBySlug(slug: string): Promise<JournalPost | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('journal_posts')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();
  if (error) throw error;
  return (data as unknown as JournalPost) || null;
}

export async function saveJournalPost(post: JournalPost): Promise<JournalPost> {
  const supabase = createClient();
  const { data, error } = await supabase.from('journal_posts').upsert(post).select().single();
  if (error) throw error;
  return data as JournalPost;
}

export async function deleteJournalPost(postId: string): Promise<boolean> {
  const supabase = createClient();
  const { error } = await supabase.from('journal_posts').delete().eq('id', postId).select('id').single();
  if (error) throw error;
  return true;
}
