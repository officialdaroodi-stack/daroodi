import type { Metadata } from 'next';

export const origin = 'https://www.daroodi.com';
export const orgId = origin + '/#organization';
export const websiteId = origin + '/#website';
export const logo = origin + '/uploads/2026/05/cropped-Droodi-Logo.jpg';
export const publicPath = (section: string, slug: string) => '/' + section + '/' + encodeURIComponent(slug);

export const pages = {
  '/': ['Bespoke Prince Coats and Hand-Embroidered Formalwear', 'Explore Daroodi’s made-to-measure prince coats, sherwanis and embroidered formalwear, handcrafted in Lahore, Pakistan.'],
  '/shop': ['Shop all products', 'Browse Daroodi garments by collection, price and availability. Explore photographs, materials, sizing and bespoke options.'],
  '/collections': ['Formalwear collections', 'Explore the Platinum, Gold, Silver and Essentials collections of hand-embroidered formalwear.'],
  '/journal': ['The Daroodi Journal', 'Read about zardozi embroidery, wedding styling and bespoke tailoring from the Daroodi atelier.'],
  '/faq': ['Frequently asked questions', 'Find answers about order lead times, garment care, sizing, shipping and bespoke commissions.'],
  '/contact': ['Contact the Lahore atelier', 'Find the Daroodi atelier in Lahore, Punjab, Pakistan. Contact the team about measurements, orders and consultations.'],
  '/our-heritage': ['Our heritage', 'Learn about the artisans, embroidery and tailoring traditions behind Daroodi.'],
  '/custom-order': ['Bespoke custom orders', 'Request a made-to-measure garment and share your design references and measurements with the atelier.'],
  '/bulk-events': ['Bulk and event orders', 'Enquire about group tailoring, ceremonial garments and coordinated event orders.'],
  '/atelier-archive': ['Atelier archive', 'Explore the embroidery and craftsmanship in the Daroodi atelier archive.'],
  '/sahib-ali-foundation': ['Sahib Ali Foundation', 'Learn about the Sahib Ali Foundation and its work with artisans and communities.'],
  '/size-guide': ['Size and measurement guide', 'Find sizing guidance and learn how to measure for Daroodi garments.'],
  '/shipping': ['Shipping and delivery', 'Read about Daroodi order processing, worldwide delivery and shipping times.'],
  '/refund-policy': ['Returns and refunds', 'Read the return, alteration and refund terms for Daroodi orders.'],
  '/privacy-policy': ['Privacy policy', 'Learn how Daroodi handles personal information, orders and measurements.'],
  '/cookie-policy': ['Cookie policy', 'Read about cookies and tracking on the Daroodi website.'],
  '/terms-conditions': ['Terms and conditions', 'Read the terms that apply to purchases, bespoke orders and use of the Daroodi website.'],
  '/sitemap': ['Site directory', 'Find Daroodi collections, products, articles and customer service pages.'],
} as const;

export function metadataFor(path: string, title: string, description: string, image?: string, type: 'article' | 'website' = 'website'): Metadata {
  const shareTitle = title + ' | Daroodi';
  const url = origin + path;
  const images = [imageUrl(image) ?? logo];
  return {
    title: shareTitle, description, alternates: { canonical: url },
    openGraph: { siteName: 'Daroodi', locale: 'en_GB', type, title: shareTitle, description, url, images },
    twitter: { card: 'summary_large_image', title: shareTitle, description, images },
  };
}

export function imageUrl(value?: string) {
  if (!value?.trim()) return undefined;
  try {
    const url = new URL(value, origin);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : undefined;
  } catch { return undefined; }
}

export function snippet(value: string | undefined, fallback: string) {
  const plain = (value || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return plain.length > 165 ? plain.slice(0, 162).replace(/\s+\S*$/, '') + '…' : plain || fallback;
}

export function breadcrumbs(items: { name: string; path: string }[]) {
  return { '@type': 'BreadcrumbList', itemListElement: [{ name: 'Home', path: '/' }, ...items].map(({ name, path }, i) =>
    ({ '@type': 'ListItem', position: i + 1, name, item: origin + path })) };
}

export function webPage(path: string, name: string, type = 'WebPage') {
  return { '@type': type, '@id': origin + path + '#webpage', url: origin + path, name, isPartOf: { '@id': websiteId }, inLanguage: 'en-GB' };
}

export const stockLabels = { in_stock: 'In stock', made_to_order: 'Made to order', out_of_stock: 'Out of stock' } as const;
