import Article from './Article';
import { publishedPost } from '@/lib/published-content';
import { metadataFor, publicPath, orgId, origin, imageUrl, snippet, breadcrumbs, webPage } from '@/lib/seo';
import { StructuredData } from '@/components/seo/StructuredData';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const p = await publishedPost((await params).slug);
  return metadataFor(publicPath('journal', p.slug), p.seo_title || p.title, p.seo_description || snippet(p.excerpt || p.content_markdown || p.content, p.title), p.featured_image_url || p.cover_image_url, 'article');
}

export default async function JournalArticle({ params }: Props) {
  const post = await publishedPost((await params).slug);
  const path = publicPath('journal', post.slug);
  const author = post.author_name || post.author;
  return <>
    <StructuredData nodes={[webPage(path, post.title), breadcrumbs([{ name: 'Journal', path: '/journal' }, { name: post.title, path }]), {
      '@type': 'BlogPosting', '@id': origin + path + '#article', headline: post.title, mainEntityOfPage: { '@id': origin + path + '#webpage' },
      image: imageUrl(post.featured_image_url || post.cover_image_url), datePublished: post.published_at || undefined,
      author: author ? { '@type': 'Person', name: author } : { '@id': orgId }, publisher: { '@id': orgId },
      description: post.excerpt || undefined, articleSection: post.category || undefined,
    }]} />
    <Article post={post} />
  </>;
}
