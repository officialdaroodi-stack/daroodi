import type { MetadataRoute } from 'next';
import { origin, pages, publicPath } from '@/lib/seo';
import { publishedList } from '@/lib/published-content';

export const dynamic = 'force-dynamic';

type Entry = { slug: string; updated_at?: string; created_at?: string; published_at?: string };

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, articles, content] = await Promise.all([
    publishedList<Entry>('products', 'slug,updated_at,created_at', 'slug'),
    publishedList<Entry>('journal_posts', 'slug,published_at', 'slug'),
    publishedList<Entry>('cms_pages', 'slug,updated_at,created_at', 'slug'),
  ]);
  const entries = (section: string, rows: Entry[]) => rows.map(row => ({
    url: origin + publicPath(section, row.slug), lastModified: row.updated_at || row.published_at || row.created_at || undefined,
  }));
  return [...Object.keys(pages).map(path => ({ url: origin + path })),
    ...entries('shop', products), ...entries('journal', articles), ...entries('pages', content)];
}
