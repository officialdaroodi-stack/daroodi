import 'server-only';
import { publicStoreClient } from '@/lib/supabase/public';
import { cache } from 'react';
import { publishedList } from '@/lib/published-content';
import { publicPath } from '@/lib/seo';
import type { CollectionTier } from '@/lib/types';

export type ShowcaseProduct = { name: string; link: string; image: string; price: string; tier: CollectionTier | ''; featured: boolean };
type Row = { title: string; slug: string; featured_image_url: string; base_price_gbp: number; sale_price_gbp: number | null; is_featured: boolean; collection: { tier: CollectionTier } | null };

export const showcaseProducts = cache(async () => {
  const rows = await publishedList<Row>('products', 'title,slug,featured_image_url,base_price_gbp,sale_price_gbp,is_featured,collection:collections(tier)', 'created_at');
  const money = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });
  return rows.map((p): ShowcaseProduct => ({
    name: p.title, link: publicPath('shop', p.slug), image: p.featured_image_url, tier: p.collection?.tier || '',
    price: money.format(p.sale_price_gbp || p.base_price_gbp), featured: p.is_featured,
  })).sort((a,b) => Number(b.featured) - Number(a.featured));
});

export type CollectionCover = { name: string; image: string };

export const collectionCovers = cache(async () => {
  const { data, error } = await publicStoreClient().from('collections').select('tier,title,hero_image_url');
  if (error) throw new Error('Could not load collection covers.', { cause: error });
  const covers: Partial<Record<CollectionTier, CollectionCover>> = {};
  for (const row of data) {
    if (row.hero_image_url) covers[row.tier as CollectionTier] = { name: row.title, image: row.hero_image_url };
  }
  return covers;
});
