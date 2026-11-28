import JournalArchive from './JournalArchive';
import { publishedList } from '@/lib/published-content';
import { metadataFor, pages } from '@/lib/seo';
import { PageSchema } from '@/components/seo/StructuredData';
import type { JournalPost } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const metadata = metadataFor('/journal', ...pages['/journal']);

export default async function Journal() {
  const posts = await publishedList<JournalPost>('journal_posts', 'id,slug,title,excerpt,category,featured_image_url,cover_image_url,author_name,author,read_time_mins,published_at', 'published_at');
  return <><PageSchema path="/journal" type="CollectionPage" /><JournalArchive posts={posts} /></>;
}
