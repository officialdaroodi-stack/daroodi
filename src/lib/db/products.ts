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

export async function saveProduct(product: Product): Promise<Product> {
  const supabase = createClient();
  const { data, error } = await supabase.from('products').upsert(product).select().single();
  if (error) throw error;
  return data as Product;
}

export async function deleteProduct(productId: string): Promise<boolean> {
  const supabase = createClient();
  const { error } = await supabase.from('products').delete().eq('id', productId).select('id').single();
  if (error) throw error;
  return true;
}
