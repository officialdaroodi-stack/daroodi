'use client';

import React, { useState, useEffect } from 'react';
import { getProducts, deleteProduct } from '@/lib/db/products';
import Link from 'next/link';
import { Product } from '@/lib/types';
import { Plus, Trash2 } from 'lucide-react';
export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    let active = true;
    getProducts(true).then(
      products => { if (active) setProducts(products); },
      () => { if (active) setNotice('Could not load products. Refresh the page to try again.'); }
    ).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const handleDelete = async (id: string) => {
    if (confirm('Delete this product from the store?')) {
      try {
        await deleteProduct(id);
        setProducts(await getProducts(true));
      } catch {
        setNotice('Could not delete this product. Refresh the list and try again.');
      }
    }
  };

  return (
    <div style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
      
      {/* Top Controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#162923', margin: 0 }}>
            Products
          </h1>
          <p style={{ fontSize: '13px', color: '#666', marginTop: '4px' }}>
            Add products and update their photos, prices and stock.
          </p>
        </div>

        <Link
          href="/admin/products/new"
          style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#162923', color: '#C9A84C', padding: '12px 22px', borderRadius: '12px', fontWeight: 700, fontSize: '13px', border: '1px solid #C9A84C', cursor: 'pointer' }}
        >
          <Plus size={16} /> Add product
        </Link>
      </div>

      {notice && <p role="status">{notice}</p>}
      {/* Products Grid Table */}
      <div style={{ background: '#FFFFFF', borderRadius: '18px', border: '1px solid #E5E0D8', overflowX: 'auto', boxShadow: '0 4px 14px rgba(0,0,0,0.03)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#F8F6F3', borderBottom: '2px solid #E5E0D8' }}>
              <th style={{ padding: '14px 16px' }}>Garment</th>
              <th style={{ padding: '14px 16px' }}>Collection</th>
              <th style={{ padding: '14px 16px' }}>Price / regular price</th>
              <th style={{ padding: '14px 16px' }}>Availability</th>
              <th style={{ padding: '14px 16px' }}>Embroidery details</th>
              <th style={{ padding: '14px 16px', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6}>Loading products…</td></tr>}
            {products.map((prod) => (
              <tr key={prod.id} style={{ borderBottom: '1px solid #E5E0D8' }}>
                <td style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <img
                    hidden={!prod.featured_image_url}
                    src={prod.featured_image_url || undefined}
                    alt={prod.title}
                    style={{ width: '50px', height: '62px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #E5E0D8' }}
                  />
                  <div>
                    <strong style={{ color: '#162923', display: 'block', fontSize: '14px' }}>{prod.title}{prod.status === 'draft' && ' · Draft'}</strong>
                    <span style={{ fontSize: '11px', color: '#888' }}>/{prod.slug}</span>
                  </div>
                </td>
                <td style={{ padding: '14px 16px' }}>
                  <span style={{ background: '#162923', color: '#C9A84C', padding: '4px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase' }}>
                    {prod.collection?.title || 'Unassigned'}
                  </span>
                </td>
                <td style={{ padding: '14px 16px' }}>
                  <strong style={{ color: '#162923', fontSize: '15px' }}>£{prod.base_price_gbp.toFixed(2)}</strong>
                  {prod.regular_price_gbp && (
                    <span style={{ fontSize: '12px', color: '#999', textDecoration: 'line-through', marginLeft: '6px' }}>
                      £{prod.regular_price_gbp.toFixed(2)}
                    </span>
                  )}
                </td>
                <td style={{ padding: '14px 16px' }}>
                  <div style={{ fontWeight: 600, color: prod.stock_status === 'in_stock' ? '#1B5E20' : '#D97706' }}>
                    {prod.stock_status === 'in_stock' ? `● In Stock (${prod.stock_quantity ?? 0} units)` : prod.stock_status === 'out_of_stock' ? 'Out of stock' : 'Made to order'}
                  </div>
                  <small style={{ color: '#888' }}>{prod.lead_time_weeks} weeks lead time</small>
                </td>
                <td style={{ padding: '14px 16px' }}>
                  <div style={{ fontSize: '12px' }}>{prod.acf_meta?.embroidery_technique || '—'}</div>
                  <div style={{ fontSize: '11px', color: '#888' }}>{prod.acf_meta?.embroidery_hours != null && `${prod.acf_meta.embroidery_hours} hours needlework`}</div>
                </td>
                <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                  <Link
                    href={`/admin/products/${encodeURIComponent(prod.id)}`}
                    style={{ background: '#F4F9F5', color: '#162923', border: '1px solid #C8E6C9', padding: '6px 12px', borderRadius: '8px', cursor: 'pointer', fontWeight: 700, marginRight: '8px' }}
                  >
                    Edit
                  </Link>
                  <button
                    aria-label={`Delete ${prod.title}`}
                    onClick={() => handleDelete(prod.id)}
                    style={{ background: '#FFF5F5', color: '#C53030', border: '1px solid #FEB2B2', padding: '6px 10px', borderRadius: '8px', cursor: 'pointer' }}
                  >
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

    </div>
  );
}
