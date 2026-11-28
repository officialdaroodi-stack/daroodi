import { notFound, redirect } from 'next/navigation';
import { ProductEditor } from '@/components/admin/ProductEditor';
import { createClient } from '@/lib/supabase/server';
import { getCurrentUser } from '@/lib/auth-server';
import { canManageProducts } from '@/lib/rbac';

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!canManageProducts((await getCurrentUser())?.role)) redirect('/admin');
  const db = await createClient();
  const [product, collections] = await Promise.all([
    id === 'new' ? { data: null, error: null } : db.from('products').select('*').eq('id', id).maybeSingle(),
    db.from('collections').select('*').order('sort_order'),
  ]);
  if (product.error || collections.error) throw Error('Could not load the product editor.');
  if (id !== 'new' && !product.data) notFound();
  return <ProductEditor key={id} product={product.data} collections={collections.data ?? []} />;
}
