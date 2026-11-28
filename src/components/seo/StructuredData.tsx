import { breadcrumbs, orgId, pages, webPage } from '@/lib/seo';

export function StructuredData({ nodes }: { nodes: object[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{
    __html: JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes }).replace(/</g, '\\u003c'),
  }} />;
}

export function PageSchema({ path, type, extra }: { path: keyof typeof pages; type?: string; extra?: object }) {
  const name = pages[path][0];
  return <StructuredData nodes={[{ ...webPage(path, name, type), about: { '@id': orgId }, ...extra }, breadcrumbs([{ name, path }])]} />;
}
