import Home from './Home';
import { publicStoreClient } from '@/lib/supabase/public';
import { collectionCovers, showcaseProducts } from '@/lib/showcase';
import { StructuredData } from '@/components/seo/StructuredData';
import { metadataFor, orgId, origin, pages, websiteId, webPage, logo } from '@/lib/seo';

export const dynamic = 'force-dynamic';

function heroProduct(catalog: Awaited<ReturnType<typeof showcaseProducts>>) {
  return catalog.find(p => p.image && p.link === '/shop/mens-premium-prince-coat-quality-fabric') ?? catalog.find(p => p.image);
}

export async function generateMetadata() {
  const [catalog, { data }] = await Promise.all([showcaseProducts(),
    publicStoreClient().from('site_settings').select('value').eq('key','tracking').maybeSingle()]);
  return { ...metadataFor('/', ...pages['/'], heroProduct(catalog)?.image),
    verification: { google: data?.value?.google_site_verification || undefined },
    other: data?.value?.adsense_publisher_id ? { 'google-adsense-account': data.value.adsense_publisher_id } : undefined,
  };
}

export default async function HomePage() {
  const [allProducts, covers] = await Promise.all([showcaseProducts(), collectionCovers()]);
  const catalog = allProducts.filter(p => p.image);
  const bySlug = (slug: string) => catalog.find(p => p.link === '/shop/' + slug);
  const hero = heroProduct(catalog);
  const highlights = [hero, bySlug('burgundy-women-blazer'), bySlug('black-brocade-tuxedo-jacket')].filter(p => p !== undefined);
  const products = [...new Set([...highlights, ...catalog])].slice(0,8);
  return <>
    {hero && <link rel="preload" as="image" href={hero.image} fetchPriority="high" />}
    <StructuredData nodes={[
      { '@type': ['Organization', 'ClothingStore'], '@id': orgId, name: 'Daroodi', alternateName: 'Daroodi Luxury Atelier',
        url: origin + '/', logo, image: hero?.image || logo,
        telephone: '+923001215532', email: 'info@daroodi.com',
        address: { '@type': 'PostalAddress', addressLocality: 'Lahore', addressRegion: 'Punjab', addressCountry: 'PK' },
        sameAs: ['https://www.instagram.com/officialdaroodi/', 'https://www.facebook.com/share/17UwBqLvC2/', 'https://www.tiktok.com/@daroodi.official7', 'https://www.youtube.com/@daroodiofficial'] },
      { '@type': 'WebSite', '@id': websiteId, name: 'Daroodi', url: origin + '/', publisher: { '@id': orgId } },
      { ...webPage('/', pages['/'][0]), about: { '@id': orgId } },
    ]} />
    <Home products={products} covers={covers} highlights={highlights} />
  </>;
}
