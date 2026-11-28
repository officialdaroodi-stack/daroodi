import ProductView from './ProductView';
import { publishedProduct, publishedList } from '@/lib/published-content';
import { publicStoreClient } from '@/lib/supabase/public';
import { metadataFor, snippet, orgId, origin, imageUrl, publicPath, breadcrumbs, webPage } from '@/lib/seo';
import { StructuredData } from '@/components/seo/StructuredData';
import type { Product, JournalPost } from '@/lib/types';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const p = await publishedProduct((await params).slug);
  return metadataFor(publicPath('shop', p.slug), p.acf_meta?.seo_title || p.title,
    p.acf_meta?.seo_description || snippet(p.description, p.title), p.featured_image_url);
}

export default async function ProductPage({ params }: Props) {
  const p = await publishedProduct((await params).slug);
  const [companions, posts, reviews] = await Promise.all([
    publishedList<Product>('products', 'id,title,slug,featured_image_url,base_price_gbp,sale_price_gbp,regular_price_gbp,collection:collections(tier)', 'created_at', 5),
    publishedList<JournalPost>('journal_posts', 'slug,title,featured_image_url,cover_image_url,published_at', 'published_at', 4),
    publicStoreClient().from('reviews').select('rating').eq('product_id', p.id).eq('status', 'approved'),
  ]);
  const ratings = (reviews.data ?? []).map(row => Number(row.rating)).filter(value => value >= 1 && value <= 5);
  const path = publicPath('shop', p.slug);
  const url = origin + path;
  const price = p.sale_price_gbp || p.base_price_gbp;
  const availability = { in_stock: 'InStock', made_to_order: 'MadeToOrder', out_of_stock: 'OutOfStock' }[p.stock_status];
  const images = [...new Set([p.featured_image_url, ...(p.gallery_images ?? [])].map(imageUrl).filter(Boolean))];
  const trail = [{ name: 'Shop', path: '/shop' }];
  if (p.collection) trail.push({ name: p.collection.title, path: '/collections#' + p.collection.tier });
  trail.push({ name: p.title, path });
  return <>
    <StructuredData nodes={[{ ...webPage(path, p.title, 'ItemPage'), mainEntity: { '@id': url + '#product' } }, breadcrumbs(trail), {
      '@type': 'Product', '@id': url + '#product', name: p.title, url, description: p.description || undefined,
      sku: p.sku || undefined, image: images.length ? images : undefined, category: p.collection?.title,
      material: p.acf_meta?.fabric_composition || undefined, brand: { '@type': 'Brand', name: 'Daroodi' },
      offers: { '@type': 'Offer', url, price, priceCurrency: 'GBP', availability: 'https://schema.org/' + availability, seller: { '@id': orgId } },
      aggregateRating: ratings.length ? { '@type': 'AggregateRating', ratingCount: ratings.length, ratingValue: (ratings.reduce((a,b) => a+b, 0) / ratings.length).toFixed(1) } : undefined,
    }]} />
    <ProductView key={p.id} product={p} companions={companions} posts={posts} ratings={ratings} />
  </>;
}
