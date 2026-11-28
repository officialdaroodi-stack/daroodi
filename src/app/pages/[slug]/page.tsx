import Link from 'next/link';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { publishedPage } from '@/lib/published-content';
import { publicPath, metadataFor, snippet, webPage, breadcrumbs } from '@/lib/seo';
import { StructuredData } from '@/components/seo/StructuredData';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const page = await publishedPage((await params).slug);
  return metadataFor(publicPath('pages',page.slug), page.seo_title || page.title, page.seo_description || snippet(page.excerpt || page.content, page.title), page.featured_image_url);
}

export default async function DynamicCMSPage({ params }: Props) {
  const page = await publishedPage((await params).slug);
  const path = publicPath('pages', page.slug);
  return (
    <article style={{ maxWidth: '860px', margin: '0 auto', padding: '40px 16px 120px' }}>
      <StructuredData nodes={[webPage(path, page.title), breadcrumbs([{ name: page.title, path }])]} />
      <Link
        href="/"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          fontSize: '0.88rem',
          color: 'var(--green-700)',
          fontWeight: 700,
          marginBottom: '28px',
          textDecoration: 'none',
        }}
      >
        <ArrowLeft size={16} /> Back to Storefront
      </Link>

      <h1 style={{ fontSize: '3rem', color: 'var(--green-900)', marginBottom: '18px', lineHeight: 1.2 }}>
        {page.title}
      </h1>

      {page.excerpt && (
        <p style={{ fontSize: '1.15rem', color: 'var(--slate-600)', marginBottom: '32px', lineHeight: 1.6, fontStyle: 'italic' }}>
          {page.excerpt}
        </p>
      )}

      {page.featured_image_url && (
        <div
          style={{
            borderRadius: 'var(--radius-xl)',
            overflow: 'hidden',
            marginBottom: '40px',
            boxShadow: 'var(--shadow-3d-card)',
            aspectRatio: '16/9',
          }}
        >
          <img
            src={page.featured_image_url}
            alt={page.title}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>
      )}

      <div
        style={{
          fontSize: '1.1rem',
          lineHeight: 1.85,
          color: 'var(--slate-800)',
          whiteSpace: 'pre-line',
        }}
      >
        {page.content}
      </div>

      <div
        style={{
          marginTop: '60px',
          padding: '40px 32px',
          background: 'linear-gradient(135deg, #0F241E 0%, #1B5E20 100%)',
          borderRadius: 'var(--radius-xl)',
          textAlign: 'center',
          color: '#FFFFFF',
          boxShadow: 'var(--shadow-3d-button)',
        }}
      >
        <Sparkles size={28} color="var(--gold-500)" style={{ margin: '0 auto 12px' }} />
        <h3 style={{ fontSize: '1.6rem', color: 'var(--cream-50)', marginBottom: '8px' }}>
          Experience Bespoke Slow Luxury
        </h3>
        <p style={{ color: 'var(--cream-200)', fontSize: '0.95rem', maxWidth: '540px', margin: '0 auto 24px', lineHeight: 1.5 }}>
          Commission a hand-embroidered prince coat tailored to your personal measurements.
        </p>
        <Link href="/shop" className="btn-3d-primary" style={{ padding: '12px 24px' }}>
          Explore Atelier Catalog →
        </Link>
      </div>
    </article>
  );
}
