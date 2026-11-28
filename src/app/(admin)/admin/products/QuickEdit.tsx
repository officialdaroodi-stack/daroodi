'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { stockLabels } from '@/lib/seo';
import type { CatalogRow, Group } from './catalog-row';

export default function QuickEdit({ product: p, collections, onSaved, onCancel }: {
  product: CatalogRow; collections: Group[]; onSaved: () => void; onCancel: () => void;
}) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const value = (key: string) => String(fields.get(key) ?? '').trim();
    const number = (key: string) => value(key) === '' ? null : Number(value(key));
    const status = value('status');
    const price = number('base') ?? 0;
    if (!value('title')) { setError('Enter a product name.'); return; }
    if (status === 'published' && (!p.featured_image_url || price <= 0)) {
      setError('Publishing requires a selling price and a main photo. Use Edit to add a photo.'); return;
    }
    const patch = {
      title: value('title'), sku: value('sku'), base_price_gbp: price, regular_price_gbp: number('regular'), sale_price_gbp: number('sale'),
      stock_status: value('stock'), stock_quantity: number('quantity'), status, collection_id: value('collection') || null,
      is_featured: fields.has('featured'), updated_at: new Date().toISOString(),
    };
    setBusy(true); setError('');
    try {
      let query = createClient().from('products').update(patch).eq('id', p.id);
      query = p.updated_at ? query.eq('updated_at', p.updated_at) : query.is('updated_at', null);
      const result = await query.select('id').maybeSingle();
      if (result.error) throw result.error;
      if (!result.data) { setError('This product changed or your access expired. Reload the list before editing again.'); return; }
      onSaved();
    } catch { setError('Could not save the product. Your edits are still here.'); }
    finally { setBusy(false); }
  }

  return <form className="quick-product" onSubmit={save} aria-label={'Quick edit ' + p.title}>
    <h3>Quick edit</h3>
    <fieldset disabled={busy}>
      <label>Product name<input autoFocus required name="title" defaultValue={p.title} /></label>
      <label>SKU<input name="sku" defaultValue={p.sku ?? ''} /></label>
      <label>Collection<select name="collection" defaultValue={p.collection_id ?? ''}><option value="">Unassigned</option>{collections.map(g => <option key={g.id} value={g.id}>{g.title}</option>)}</select></label>
      <label>Selling price (£)<input name="base" type="number" min="0" step=".01" defaultValue={p.base_price_gbp} /></label>
      <label>Regular price before discount (£)<input name="regular" type="number" min="0" step=".01" defaultValue={p.regular_price_gbp ?? ''} /></label>
      <label>Sale price (£)<input name="sale" type="number" min=".01" step=".01" defaultValue={p.sale_price_gbp ?? ''} /></label>
      <label>Availability<select name="stock" defaultValue={p.stock_status}>{Object.entries(stockLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label>Stock quantity<input name="quantity" type="number" min="0" step="1" placeholder="Untracked" defaultValue={p.stock_quantity ?? ''} /></label>
      <label>Status<select name="status" defaultValue={p.status ?? 'published'}><option value="published">Published</option><option value="draft">Draft</option></select></label>
      <label className="inline-check"><input type="checkbox" name="featured" defaultChecked={p.is_featured} /> Featured product</label>
    </fieldset>
    {error && <p role="alert">{error}</p>}
    <div className="catalog-actions"><button className="admin-primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button><button type="button" disabled={busy} onClick={onCancel}>Cancel</button></div>
  </form>;
}
