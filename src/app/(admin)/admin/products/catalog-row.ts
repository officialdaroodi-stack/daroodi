import type { Product } from '@/lib/types';

export type CatalogRow = Pick<Product, 'id' | 'title' | 'slug' | 'sku' | 'categories' | 'tags' | 'status' | 'featured_image_url' | 'base_price_gbp' | 'regular_price_gbp' | 'sale_price_gbp' | 'stock_status' | 'stock_quantity' | 'is_featured' | 'lead_time_weeks' | 'updated_at' | 'created_at'> & {
  collection_id: string | null; collection: { title: string } | null; technique: string | null; hours: string | null;
};
export type Group = { id: string; title: string };
