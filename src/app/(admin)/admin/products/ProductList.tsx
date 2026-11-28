'use client';

import { Fragment, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { matchesProduct } from '@/lib/product-search';
import { stockLabels } from '@/lib/seo';
import { deleteProduct } from '@/lib/db/products';
import QuickEdit from './QuickEdit';
import type { CatalogRow, Group } from './catalog-row';

const money = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });
const pageSize = 20;
const currentPrice = (p: CatalogRow) => p.sale_price_gbp || p.base_price_gbp;

export default function ProductList({ products, collections }: { products: CatalogRow[]; collections: Group[] }) {
  const router = useRouter();
  const [refreshing, startTransition] = useTransition();
  const [term, setTerm] = useState('');
  const [status, setStatus] = useState('All');
  const [group, setGroup] = useState('');
  const [stock, setStock] = useState('');
  const [sort, setSort] = useState('new');
  const [page, setPage] = useState(1);
  const [edit, setEdit] = useState('');
  const [message, setMessage] = useState('');
  const [deleting, setDeleting] = useState('');
  const counts = { All: products.length, Published: products.filter(p => p.status !== 'draft').length, Drafts: products.filter(p => p.status === 'draft').length };
  const filtered = products.filter(p => matchesProduct(p, term) && (!group || (p.collection_id ?? 'none') === group) &&
    (!stock || p.stock_status === stock) && (status === 'All' || (status === 'Drafts') === (p.status === 'draft')));
  if (sort === 'name') filtered.sort((a, b) => a.title.localeCompare(b.title));
  if (sort === 'low' || sort === 'high') filtered.sort((a,b) => (currentPrice(a) - currentPrice(b)) * (sort === 'low' ? 1 : -1));
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(pages, page);
  const visible = filtered.slice((current - 1) * pageSize, current * pageSize);
  function resetPage() { setPage(1); setEdit(''); }
  function refresh(text: string) { setEdit(''); setMessage(text); startTransition(() => router.refresh()); }
  async function remove(p: CatalogRow) {
    if (!window.confirm('Permanently delete “' + p.title + '”?')) return;
    setDeleting(p.id);
    try { await deleteProduct(p.id); refresh('Product deleted.'); }
    catch { setMessage('Could not delete the product. Refresh and try again.'); }
    finally { setDeleting(''); }
  }
  return <div className="product-list" aria-busy={refreshing}>
    <header className="admin-page-heading"><h1>Products</h1><Link className="admin-primary" href="/admin/products/new">Add product</Link></header>
    <nav className="catalog-views" aria-label="Product status">{Object.entries(counts).map(([tab,count]) =>
      <button type="button" key={tab} aria-pressed={status === tab} onClick={() => { setStatus(tab); resetPage(); }}>{tab} <span>({count})</span></button>)}</nav>
    <div className="catalog-filters">
      <label>Search products<input type="search" placeholder="Name, SKU, category or tag" value={term} onChange={e => { setTerm(e.target.value); resetPage(); }} /></label>
      <label>Collection<select value={group} onChange={e => { setGroup(e.target.value); resetPage(); }}><option value="">All collections</option><option value="none">Unassigned</option>{collections.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>
      <label>Availability<select value={stock} onChange={e => { setStock(e.target.value); resetPage(); }}><option value="">Any availability</option>{Object.entries(stockLabels).map(([key,label]) => <option value={key} key={key}>{label}</option>)}</select></label>
      <label>Sort by<select value={sort} onChange={e => { setSort(e.target.value); resetPage(); }}><option value="new">Newest first</option><option value="name">Name A–Z</option><option value="low">Lowest price</option><option value="high">Highest price</option></select></label>
    </div>
    {message && <p role="status">{message}</p>}
    <div className="catalog-scroll"><table className="catalog-table"><thead><tr><th>Product</th><th>Collection</th><th>Price</th><th>Availability</th><th>Embroidery</th></tr></thead><tbody>
      {visible.map(p => <Fragment key={p.id}><tr>
        <td><div className="catalog-product">{p.featured_image_url && <img src={p.featured_image_url} alt="" width="44" height="54" loading="lazy" />}
          <div><Link className="catalog-name" href={'/admin/products/' + encodeURIComponent(p.id)}>{p.title}</Link>{p.status === 'draft' && ' · Draft'}{p.is_featured && <small>Featured</small>}
          {p.sku && <small>SKU {p.sku}</small>}
          <div className="catalog-row-actions"><Link href={'/admin/products/' + encodeURIComponent(p.id)}>Edit</Link>
            <button type="button" aria-expanded={edit === p.id} onClick={() => { setMessage(''); setEdit(edit === p.id ? '' : p.id); }}>Quick edit</button>
            {p.status !== 'draft' && <Link href={'/shop/' + encodeURIComponent(p.slug)}>View</Link>}
            <button className="delete-product" disabled={!!deleting || refreshing} onClick={() => remove(p)}>Delete</button></div>
          </div></div></td>
        <td>{p.collection?.title || 'Unassigned'}</td>
        <td>{money.format(currentPrice(p))}{(p.regular_price_gbp ?? p.base_price_gbp) > currentPrice(p) && <small><del>{money.format(p.regular_price_gbp ?? p.base_price_gbp)}</del></small>}</td>
        <td>{stockLabels[p.stock_status]}{p.stock_quantity != null && <small>{p.stock_quantity} units</small>}{p.lead_time_weeks > 0 && <small>{p.lead_time_weeks} weeks lead time</small>}</td>
        <td>{p.technique || '—'}{p.hours != null && <small>{p.hours} hours</small>}</td>
      </tr>{edit === p.id && <tr><td colSpan={5}><QuickEdit product={p} collections={collections} onCancel={() => setEdit('')} onSaved={() => refresh('Product updated.')} /></td></tr>}</Fragment>)}
      {visible.length === 0 && <tr><td colSpan={5}>No products match these filters.</td></tr>}
    </tbody></table></div>
    <div className="catalog-pagination"><span aria-live="polite">{filtered.length} {filtered.length === 1 ? 'product' : 'products'}</span>
      {pages > 1 && <><button disabled={current === 1} onClick={() => { setPage(current-1); setEdit(''); }}>Previous</button><span>Page {current} of {pages}</span>
      <button disabled={current === pages} onClick={() => { setPage(current+1); setEdit(''); }}>Next</button></>}
    </div>
  </div>;
}
