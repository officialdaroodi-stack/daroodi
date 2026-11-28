import ShopView from './ShopView';
import { shopProducts } from '@/lib/published-content';
import { metadataFor, pages, origin, publicPath } from '@/lib/seo';
import { PageSchema } from '@/components/seo/StructuredData';
import { matchesProduct } from '@/lib/product-search';

export const dynamic = 'force-dynamic';
type Props = { searchParams: Promise<{ search?: string | string[]; collection?: string }> };
export async function generateMetadata({ searchParams }: Props) {
  const search = (await searchParams).search;
  return { ...metadataFor('/shop', ...pages['/shop']), ...(search && { robots: { index: false, follow: true } }) };
}

export default async function Shop({ searchParams }: Props) {
  const [products, { search, collection }] = await Promise.all([shopProducts(), searchParams]);
  const term = (Array.isArray(search) ? search[0] : search) || '';
  const tier = collection && ['platinum','gold','silver','essentials'].includes(collection) ? collection : 'all';
  const entries = products.filter(p => matchesProduct(p, term) && (tier === 'all' || p.collection?.tier === tier)).map((p, i) => ({ '@type': 'ListItem', position: i+1, name: p.title, url: origin + publicPath('shop', p.slug) }));
  return <><PageSchema path="/shop" type="CollectionPage" extra={{ mainEntity: { '@type': 'ItemList', itemListElement: entries } }} /><ShopView key={term + tier} products={products} term={term} tier={tier} /></>;
}
