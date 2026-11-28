import { createClient } from '@/lib/supabase/client';
import { Product } from '@/lib/types';

export async function getProducts(includeDrafts = false): Promise<Product[]> {
  const supabase = createClient();
  let query = supabase.from('products').select('*, collection:collections(*)');
  if (!includeDrafts) query = query.eq('status', 'published');
  const { data, error } = await query
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as unknown as Product[];
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('products')
    .select('*, collection:collections(*)')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();
  if (error) throw error;
  return (data as unknown as Product) || null;
}

export async function saveProduct(product: Product, expectedUpdatedAt?: string | null): Promise<Product> {
  const supabase = createClient();
  let query = expectedUpdatedAt === undefined ? supabase.from('products').insert(product) : supabase.from('products').update(product).eq('id', product.id);
  if (expectedUpdatedAt !== undefined) query = expectedUpdatedAt ? query.eq('updated_at', expectedUpdatedAt) : query.is('updated_at', null);
  const { data, error } = await query.select().single();
  if (error) throw error;
  return data as Product;
}

export async function deleteProduct(productId: string): Promise<boolean> {
  const supabase = createClient();
  const { error } = await supabase.from('products').delete().eq('id', productId).select('id').single();
  if (error) throw error;
  return true;
}
