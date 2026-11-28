import { publicStoreClient } from '@/lib/supabase/public';

export const dynamic = 'force-dynamic';
export async function GET() {
  const {data,error} = await publicStoreClient().from('site_settings').select('value').eq('key','tracking').maybeSingle();
  if (error) return new Response('Unavailable',{status:503});
  const id = String(data?.value?.adsense_publisher_id || '');
  if (!/^ca-pub-\d{16}$/.test(id)) return new Response(null,{status:404});
  return new Response('google.com, ' + id.slice(3) + ', DIRECT, f08c47fec0942fa0\n', {headers:{'Content-Type':'text/plain; charset=utf-8'}});
}
