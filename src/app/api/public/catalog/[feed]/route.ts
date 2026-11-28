import { catalogChannels, catalogCsv, catalogSettingsKey, FeedProduct } from '@/lib/catalog';
import { publicStoreClient } from '@/lib/supabase/public';

export async function GET(request: Request, { params }: { params: Promise<{ feed: string }> }) {
  const { feed } = await params;
  const channel = catalogChannels.find(name => name + '.csv' === feed);
  if (!channel) return new Response(null, {status:404});
  const db = publicStoreClient();
  const setting = await db.from('site_settings').select('value').eq('key',catalogSettingsKey(channel)).maybeSingle();
  if (setting.error) return new Response('Catalog settings unavailable.',{status:503});
  if (setting.data?.value?.enabled !== true) return new Response('This feed is disabled.',{status:404});
  const products: FeedProduct[] = [];
  for (let offset = 0; ; offset += 500) {
    const {data,error} = await db.from('products').select('id,slug,title,description,featured_image_url,stock_status,base_price_gbp,sale_price_gbp')
      .eq('status','published').order('id').range(offset,offset+499);
    if (error) return new Response('Catalog temporarily unavailable.',{status:503});
    products.push(...data);
    if (data.length < 500) break;
  }
  return new Response(catalogCsv(products,channel,new URL(request.url).origin), {
    headers:{'Content-Type':'text/csv; charset=utf-8','Cache-Control':'no-store'},
  });
}
