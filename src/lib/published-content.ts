import 'server-only';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import { publicStoreClient } from '@/lib/supabase/public';
import type { Product, JournalPost, CMSPage } from '@/lib/types';

const productSelect = '*, collection:collections(*)';

async function published<T>(table: string, select: string, slug: string): Promise<T> {
  const { data, error } = await publicStoreClient().from(table).select(select).eq('slug', slug).eq('status', 'published').maybeSingle();
  if (error) throw new Error('Could not load published content.', { cause: error });
  if (!data) notFound();
  return data as T;
}

export const publishedProduct = cache((slug: string) => published<Product>('products', productSelect, slug));
export const publishedPost = cache((slug: string) => published<JournalPost>('journal_posts', '*', slug));
export const publishedPage = cache((slug: string) => published<CMSPage>('cms_pages', '*', slug));

export async function publishedList<T>(table: 'products' | 'journal_posts' | 'cms_pages', columns: string, order: string, limit?: number): Promise<T[]> {
  const db = publicStoreClient();
  const rows: T[] = [];
  for (let offset = 0; ; offset += 500) {
    const size = limit ? Math.min(limit - offset, 500) : 500;
    const { data, error } = await db.from(table).select(columns).eq('status', 'published')
      .order(order, { ascending: false }).order('id').range(offset, offset + size - 1);
    if (error) throw new Error('Could not load published content.', { cause: error });
    rows.push(...data as T[]);
    if (data.length < size || rows.length === limit) return rows;
  }
}

export const shopProducts = () => publishedList<Product>('products', productSelect, 'created_at');
