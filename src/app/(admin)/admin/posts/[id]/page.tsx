import { notFound, redirect } from 'next/navigation';
import { PostEditor } from '@/components/admin/PostEditor';
import { createClient } from '@/lib/supabase/server';
import { getCurrentUser } from '@/lib/auth-server';
import { canEditPosts } from '@/lib/rbac';

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user || !canEditPosts(user.role)) redirect('/admin');
  const db = await createClient();
  const { data, error } = id === 'new' ? { data: null, error: null }
    : await db.from('journal_posts').select('*').eq('id', id).maybeSingle();
  if (error) throw Error('Could not load the blog editor.');
  if (id !== 'new' && !data) notFound();
  return <PostEditor key={id} post={data} author={user.full_name || user.email} />;
}
