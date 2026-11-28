'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { getOrders } from '@/lib/db/orders';
import { Order } from '@/lib/types';
import {
  DollarSign,
  ShoppingBag,
  Scissors,
  TrendingUp,
} from 'lucide-react';

export default function AdminDashboardOverview() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [failed,setFailed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const ordersData = await getOrders();
        if (!cancelled) setOrders(ordersData);
      } catch (err) {
        if (!cancelled) setFailed(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // Calculate Metrics
  const totalRevenue = orders.filter(o => o.payment_status === 'paid' && o.status !== 'cancelled' && o.currency === 'GBP').reduce((acc, o) => acc + (o.grand_total || 0), 0);
  const inTailoringCount = orders.filter((o) => o.status === 'in_tailoring').length;
  const pendingOrders = orders.filter(order => order.status === 'pending').length;

  return (
    <div>
      {/* Executive Welcome Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0F241E 0%, #1B5E20 100%)',
          color: '#FFFFFF',
          padding: '30px',
          borderRadius: 'var(--radius-xl)',
          marginBottom: '32px',
          boxShadow: 'var(--shadow-3d-card)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '20px',
        }}
      >
        <div>
          <h1 style={{ fontSize: '2rem', color: '#fff', margin: '6px 0' }}>
            Dashboard
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.9rem' }}>
            View sales, check recent orders and manage products.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <Link href="/admin/orders" className="btn-3d-secondary" style={{ padding: '10px 18px', fontSize: '0.85rem' }}>
            View orders
          </Link>
          <Link href="/admin/products" className="btn-3d-secondary" style={{ padding: '10px 18px', fontSize: '0.85rem' }}>
            Manage products
          </Link>
        </div>
      </div>

      {/* 3D KPI Metrics Grid */}
      {failed && <p role="alert">Could not load order totals. Refresh to try again.</p>}
      <div className="metrics-grid">
        <div className="stat-card">
          <div className="stat-icon-wrap stat-icon-green">
            <DollarSign size={24} />
          </div>
          <div>
            <div className="stat-value">{loading || failed ? '—' : '£' + totalRevenue.toLocaleString()}</div>
            <div className="stat-label">Paid sales (GBP)</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrap stat-icon-gold">
            <ShoppingBag size={24} />
          </div>
          <div>
            <div className="stat-value">{loading || failed ? '—' : orders.length}</div>
            <div className="stat-label">Total orders</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrap stat-icon-purple">
            <Scissors size={24} />
          </div>
          <div>
            <div className="stat-value">{loading || failed ? '—' : inTailoringCount}</div>
            <div className="stat-label">Orders in tailoring</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrap stat-icon-blue">
            <TrendingUp size={24} />
          </div>
          <div>
            <div className="stat-value">
              {loading || failed ? '—' : pendingOrders}
            </div>
            <div className="stat-label">
              Pending orders
            </div>
          </div>
        </div>
      </div>

      {/* Recent Orders Processing Table */}
      <div className="data-card">
        <div className="data-card-header">
          <h2 className="data-card-title">Recent orders</h2>
          <Link href="/admin/orders" className="btn-3d-secondary" style={{ padding: '6px 14px', fontSize: '0.78rem' }}>
            View all orders →
          </Link>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order Number</th>
                <th>Customer or agent</th>
                <th>Product and size</th>
                <th>Total (£)</th>
                <th>Status</th>
                <th>Payment</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '24px', color: 'var(--slate-500)' }}>
                    Loading orders…
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '24px', color: 'var(--slate-500)' }}>
                    No orders found.
                  </td>
                </tr>
              ) : (
                orders.map((ord) => (
                  <tr key={ord.id}>
                    <td>
                      <strong style={{ color: 'var(--green-900)' }}>{ord.order_number}</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--slate-500)' }}>{ord.order_type.replace('_', ' ')}</div>
                    </td>
                    <td>
                      <div>{ord.shipping_address.full_name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--slate-500)' }}>{ord.shipping_address.city}, {ord.shipping_address.country}</div>
                    </td>
                    <td>
                      {ord.items?.[0]?.product?.title}
                      <div style={{ fontSize: '0.75rem', color: 'var(--green-700)', fontWeight: 600 }}>
                        {ord.items?.[0]?.selected_size}
                      </div>
                    </td>
                    <td>
                      <strong>£{ord.grand_total}</strong>
                    </td>
                    <td>
                      <span className={`status-pill status-${ord.status}`}>
                        {ord.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontSize: '0.78rem', background: '#E8F5E9', color: '#2E7D32', padding: '3px 8px', borderRadius: '4px', fontWeight: 600 }}>
                        {ord.payment_status}
                      </span>
                    </td>
                    <td>
                      <Link
                        href={`/admin/orders/${ord.id}`}
                        className="btn-3d-secondary"
                        style={{ padding: '6px 12px', fontSize: '0.75rem' }}
                      >
                        View order
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}