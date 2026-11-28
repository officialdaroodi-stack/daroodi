import type { Product } from '@/lib/types';

type SearchFields = Pick<Product, 'id' | 'title' | 'slug' | 'sku' | 'categories' | 'tags'> & { collection?: { title: string } | null };

export function matchesProduct(product: SearchFields, query: string) {
  const text = [product.title, product.sku, product.slug, product.id, product.collection?.title,
    ...(product.categories ?? []), ...(product.tags ?? [])].join(' ').toLowerCase();
  return query.trim().toLowerCase().split(/\s+/).every(word => text.includes(word));
}
