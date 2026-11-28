import Directory from './Directory';
import { publishedList } from '@/lib/published-content';
import type { Product, JournalPost } from '@/lib/types';
export const dynamic = 'force-dynamic';

export default async function SitemapPage() {
  const [products, journalPosts, content] = await Promise.all([
    publishedList<Product>('products','id,title,slug,description,base_price_gbp,sale_price_gbp,acf_meta','created_at'),
    publishedList<JournalPost>('journal_posts','id,slug,title,excerpt,read_time_mins,author,author_name','published_at'),
    publishedList<{title:string;slug:string;excerpt:string}>('cms_pages','title,slug,excerpt','created_at'),
  ]);
  return <Directory products={products} journalPosts={journalPosts} content={content} />;
}
