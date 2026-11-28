import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

type CartLine = { productId: string; quantity: number; size: string; color?: string; custom?: boolean; measurements?: Record<string, string | number> };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function invalid(message: string, status = 400) { return Response.json({error:message},{status}); }

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const address = body?.address;
  if (!uuid.test(body?.requestId ?? '') || !address || !Array.isArray(body?.items) || !body.items.length || body.items.length > 100)
    return invalid('Check your shopping bag and try again.');
  const fields = ['fullName','email','phone','address','city','country','postalCode'] as const;
  if (!fields.every(key => typeof address[key] === 'string' && address[key].trim() && address[key].length <= 500) ||
    !/^\S+@\S+\.\S+$/.test(address.email)) return invalid('Enter your contact and delivery details.');
  const lines: CartLine[] = body.items;
  if (!lines.every(i => i && typeof i.productId === 'string' && Number.isInteger(i.quantity) && i.quantity > 0 && i.quantity <= 100 &&
    typeof i.size === 'string' && i.size.length <= 100 && (!i.color || typeof i.color === 'string' && i.color.length <= 100) &&
    (!i.measurements || typeof i.measurements === 'object' && JSON.stringify(i.measurements).length < 3000))) return invalid('Check the items and quantities in your bag.');
  const db = createAdminClient();
  const client = await createClient();
  const {data:{user}} = await client.auth.getUser();
  const id = 'order-' + body.requestId;
  const lookup = () => db.from('orders').select('order_number,customer_id,shipping_address').eq('id',id).maybeSingle();
  function existing(row: {order_number:string; customer_id:string|null; shipping_address:{email:string}}) {
    return row.customer_id === (user?.id ?? null) && row.shipping_address.email === address.email.trim()
      ? Response.json({orderNumber:row.order_number}) : invalid('Start a new checkout and try again.',409);
  }
  const prior = await lookup();
  if (prior.error) return invalid('Orders are temporarily unavailable. Please try again.',503);
  if (prior.data) return existing(prior.data);
  const result = await db.from('products').select('id,title,slug,featured_image_url,stock_status,base_price_gbp,sale_price_gbp')
    .eq('status','published').in('id',[...new Set(lines.map(l => l.productId))]);
  if (result.error) return invalid('Could not check prices. Try again.',503);
  const catalog = new Map(result.data.map(p => [p.id,p]));
  const items = [];
  let pennies = 0;
  for (const line of lines) {
    const p = catalog.get(line.productId);
    if (!p || p.stock_status === 'out_of_stock') return invalid('An item is no longer available. Update your shopping bag.',409);
    const unit = Math.round((p.sale_price_gbp || p.base_price_gbp)*100);
    if (unit <= 0) return invalid('This product does not have a selling price.',409);
    pennies += unit * line.quantity;
    items.push({product_id:p.id,product:{id:p.id,title:p.title,slug:p.slug,featured_image_url:p.featured_image_url},quantity:line.quantity,
      unit_price:unit/100,total_price:unit*line.quantity/100,selected_size:line.size,selected_color:line.color,is_custom_sizing:!!line.custom,
      measurements:line.custom ? line.measurements : undefined});
  }
  if (pennies !== Math.round(Number(body.expectedTotal)*100)) return invalid('A price has changed. Refresh your bag before ordering.',409);
  let agentId: string | null = null;
  if (typeof body.ref === 'string' && /^[a-f0-9-]{36}$/i.test(body.ref)) {
    const ref = await db.from('profiles').select('id').eq('id',body.ref).in('role',['regional_sales_agent','country_sales_manager']).maybeSingle();
    if (ref.error) return invalid('Could not verify the referral. Try again.',503);
    agentId = ref.data?.id ?? null;
  }
  const number = 'DAR-' + crypto.randomUUID().toUpperCase();
  const firstCustom = items.find(i => i.is_custom_sizing);
  const {error} = await db.from('orders').insert({
    id, order_number:number,customer_id:user?.id ?? null,agent_id:agentId,order_type:firstCustom ? 'bespoke_custom' : 'ready_to_wear',
    shipping_address:{full_name:address.fullName.trim(),email:address.email.trim(),phone:address.phone.trim(),address_line1:address.address.trim(),
      city:address.city.trim(),country:address.country.trim(),postal_code:address.postalCode.trim()},
    items, measurements:firstCustom?.measurements ?? null, currency:'GBP', subtotal:pennies/100, grand_total:pennies/100,
    payment_method:'pending',payment_status:'unpaid',status:'pending',
  });
  if (error?.code === '23505') { const repeat = await lookup(); if (repeat.data) return existing(repeat.data); }
  if (error) return invalid('Could not save your order. Your shopping bag is still here.',503);
  return Response.json({orderNumber:number},{status:201});
}
