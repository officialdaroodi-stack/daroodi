import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth-server';
import { canManageProducts } from '@/lib/rbac';
import { createClient } from '@/lib/supabase/server';
import ProductList from './ProductList';
import type { CatalogRow } from './catalog-row';

export default async function AdminProductsPage() {
  if (!canManageProducts((await getCurrentUser())?.role)) redirect('/admin');
  const db = await createClient();
  const collections = db.from('collections').select('id,title').order('sort_order');
  async function list() {
    const rows: CatalogRow[] = [];
    for (let start = 0; ; start += 500) {
      const { data, error } = await db.from('products').select('id,title,slug,sku,collection_id,collection:collections(title),categories,tags,status,featured_image_url,base_price_gbp,regular_price_gbp,sale_price_gbp,stock_status,stock_quantity,is_featured,lead_time_weeks,updated_at,created_at,technique:acf_meta->>embroidery_technique,hours:acf_meta->>embroidery_hours')
        .order('created_at', { ascending: false }).order('id').range(start, start + 499);
      if (error) throw new Error('Could not load products.', { cause: error });
      rows.push(...data as unknown as CatalogRow[]);
      if (data.length < 500) return rows;
    }
  }
  const [rows, groups] = await Promise.all([list(), collections]);
  if (groups.error) throw new Error('Could not load collections.');
  return <ProductList products={rows} collections={groups.data} />;
}
