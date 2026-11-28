export const catalogChannels = ['facebook', 'tiktok'] as const;
export type CatalogChannel = typeof catalogChannels[number];
export const catalogSettingsKey = (channel: CatalogChannel) => `catalog_${channel}`;
export const feedPath = (channel: CatalogChannel) => `/api/public/catalog/${channel}.csv`;

export interface FeedProduct {
  id: string; slug: string; title: string; description: string; featured_image_url: string;
  stock_status: string; base_price_gbp: number; sale_price_gbp: number | null;
}

export function catalogPhotoSource(value: string, origin: string): URL | null {
  try {
    const u = new URL(value, origin);
    if (u.protocol !== 'https:' && !(u.origin === origin && u.protocol === 'http:')) return null;
    if (u.username || u.password) return null;
    return u;
  } catch { return null; }
}

export function canConvertPhoto(url: URL, origin: string): boolean {
  return (url.origin === origin && url.pathname.startsWith('/uploads/')) ||
    (url.origin === process.env.NEXT_PUBLIC_SUPABASE_URL && url.pathname.startsWith('/storage/v1/object/public/products/'));
}

export function catalogCsv(products: FeedProduct[], channel: CatalogChannel, origin: string) {
  const rows: string[][] = [[channel === 'tiktok' ? 'sku_id' : 'id', 'title', 'description', 'availability', 'condition', 'price', 'link', 'image_link', 'brand']];
  for (const p of products) {
    const photo = p.featured_image_url && catalogPhotoSource(p.featured_image_url, origin);
    const price = p.sale_price_gbp || p.base_price_gbp;
    if (!photo || !p.slug || !p.title.trim() || !p.description?.trim() || !(price > 0)) continue;
    let image = photo.href;
    if (channel === 'tiktok' && !/\.(jpe?g|png)$/i.test(photo.pathname)) {
      if (!canConvertPhoto(photo, origin)) continue;
      image = new URL('/api/public/catalog/photos/' + encodeURIComponent(p.id) + '.jpg', origin).href;
    }
    const availability = p.stock_status === 'out_of_stock' ? 'out of stock' : p.stock_status === 'made_to_order'
      ? 'available for order' : 'in stock';
    rows.push([p.id, p.title, p.description, availability, 'new', price.toFixed(2) + ' GBP',
      new URL('/shop/' + encodeURIComponent(p.slug),origin).href, image, 'Daroodi']);
  }
  return rows.map(row => row.map(field => '"' + field.replaceAll('"','""') + '"').join(',')).join('\r\n') + '\r\n';
}
