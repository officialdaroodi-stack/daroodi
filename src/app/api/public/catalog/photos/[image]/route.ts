import sharp from 'sharp';
import { catalogPhotoSource, canConvertPhoto } from '@/lib/catalog';
import { publicStoreClient } from '@/lib/supabase/public';

export async function GET(request: Request, { params }: { params: Promise<{ image: string }> }) {
  const { image } = await params;
  if (!image.endsWith('.jpg')) return new Response(null,{status:404});
  const db = publicStoreClient();
  const {data,error} = await db.from('products').select('featured_image_url').eq('id',image.slice(0,-4)).eq('status','published').maybeSingle();
  if (error) return new Response(null,{status:503});
  if (!data?.featured_image_url) return new Response(null,{status:404});
  const origin = process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : new URL(request.url).origin;
  const url = catalogPhotoSource(data.featured_image_url,origin);
  if (!url || !canConvertPhoto(url,origin)) return new Response(null,{status:404});
  try {
    const source = await fetch(url,{redirect:'error',signal:AbortSignal.timeout(12000)});
    if (!source.ok) return new Response(null,{status:source.status === 404 ? 404 : 502});
    const jpeg = await sharp(Buffer.from(await source.arrayBuffer()), {limitInputPixels:64000000})
      .rotate().resize({width:1500,height:1500,fit:'inside',withoutEnlargement:true}).flatten({background:'#fff'}).jpeg({quality:88}).toBuffer();
    return new Response(new Uint8Array(jpeg),{headers:{'Content-Type':'image/jpeg','Cache-Control':'public, max-age=300'}});
  } catch { return new Response(null,{status:502}); }
}
