'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { Trash2, ShieldCheck, ArrowRight, CheckCircle } from 'lucide-react';
import { trackEvent } from '@/lib/analytics';

export default function CartPage() {
  const { cart, removeFromCart, updateQuantity, clearCart, subtotal } = useCart();
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [orderCompleteNumber, setOrderCompleteNumber] = useState<string | null>(null);

  // Fire begin_checkout when the user opens the checkout form
  useEffect(() => {
    if (isCheckingOut && !orderCompleteNumber) {
      trackEvent('begin_checkout', {
        value: subtotal,
        currency: 'GBP',
        metadata: { num_items: cart.length },
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCheckingOut]);

  // Fire view_cart on landing
  useEffect(() => {
    if (cart.length > 0) {
      trackEvent('view_cart', { value: subtotal, currency: 'GBP', metadata: { num_items: cart.length } });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [formData, setFormData] = useState({
    fullName: '', email: '', phone: '', address: '', city: '', country: '', postalCode: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true); setCheckoutError('');
    try {
      const items = cart.map(i => ({ productId:i.product.id, quantity:i.quantity, size:i.selectedSize, color:i.selectedColor, custom:i.isCustomSizing, measurements:i.measurements }));
      const key = JSON.stringify([items,formData,subtotal]);
      const cached = JSON.parse(sessionStorage.getItem('daroodi_checkout_attempt') || 'null');
      const requestId = cached?.key === key ? cached.id : crypto.randomUUID();
      sessionStorage.setItem('daroodi_checkout_attempt',JSON.stringify({key,id:requestId}));
      const response = await fetch('/api/public/orders',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({requestId,items,address:formData,expectedTotal:subtotal,ref:sessionStorage.getItem('daroodi_referral')})});
      const result = await response.json();
      if (!response.ok || !result.orderNumber) throw Error(result.error || 'Could not save your order.');
      sessionStorage.removeItem('daroodi_checkout_attempt');
      setOrderCompleteNumber(result.orderNumber); clearCart(); setIsCheckingOut(false);
    } catch (cause) { setCheckoutError(cause instanceof Error ? cause.message : 'Could not save this order. Try again.'); }
    finally { setSubmitting(false); }
  };

  if (orderCompleteNumber) {
    return (
      <div style={{ maxWidth: '700px', margin: '60px auto', padding: '40px 20px', background: 'var(--white)', borderRadius: 'var(--radius-xl)', textAlign: 'center', border: '1px solid var(--cream-300)', boxShadow: 'var(--shadow-3d-card)' }}>
        <CheckCircle size={64} color="var(--green-700)" style={{ margin: '0 auto 16px' }} />
        <h1 style={{ fontSize: '2.4rem', color: 'var(--green-900)' }}>Order received</h1>
        <p style={{ fontSize: '1.1rem', color: 'var(--slate-700)', marginTop: '8px' }}>
          Your bespoke order reference: <strong style={{ color: 'var(--green-700)' }}>{orderCompleteNumber}</strong>
        </p>
        <p style={{ color: 'var(--slate-500)', fontSize: '0.9rem', marginTop: '12px', lineHeight: 1.6 }}>
          Your order is saved and payment is pending. Keep your order reference.
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '14px', marginTop: '30px' }}>
          <Link href="/account" className="btn-3d-primary">
            View my orders →
          </Link>
          <Link href="/shop" className="btn-3d-secondary">
            Continue Browsing
          </Link>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div style={{ maxWidth: '600px', margin: '80px auto', textAlign: 'center', padding: '40px 20px' }}>
        <h1 style={{ fontSize: '2rem', color: 'var(--green-900)', marginBottom: '12px' }}>Your Shopping Bag is Empty</h1>
        <p style={{ color: 'var(--slate-500)', marginBottom: '24px' }}>Explore our made-to-order imperial coats and blazers.</p>
        <Link href="/shop" className="btn-3d-primary">
          Explore Catalog <ArrowRight size={16} />
        </Link>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '40px 16px 100px' }}>
      <h1 style={{ fontSize: '2.6rem', color: 'var(--green-900)', marginBottom: '32px' }}>
        Your Luxury Shopping Bag
      </h1>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '40px', alignItems: 'flex-start' }}>
        {/* Cart Item List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {cart.map((item, idx) => (
            <div
              key={idx}
              style={{
                background: 'var(--white)',
                border: '1px solid var(--cream-300)',
                borderRadius: 'var(--radius-lg)',
                padding: '20px',
                display: 'flex',
                gap: '20px',
                alignItems: 'center',
                boxShadow: 'var(--shadow-3d-card)',
              }}
            >
              <img
                src={item.product.featured_image_url}
                alt={item.product.title}
                style={{ width: '80px', height: '100px', objectFit: 'cover', borderRadius: '10px' }}
              />

              <div style={{ flexGrow: 1 }}>
                <h3 style={{ fontSize: '1.1rem', color: 'var(--green-900)', marginBottom: '4px' }}>
                  {item.product.title}
                </h3>
                <div style={{ fontSize: '0.82rem', color: 'var(--slate-500)' }}>
                  Size: <strong style={{ color: 'var(--green-900)' }}>{item.selectedSize}</strong>
                  {item.selectedColor && <span> · Color: {item.selectedColor}</span>}
                </div>
                {item.isCustomSizing && item.measurements && (
                  <div style={{ fontSize: '0.78rem', color: 'var(--green-700)', marginTop: '4px', background: 'var(--green-50)', padding: '4px 8px', borderRadius: '6px', display: 'inline-block' }}>
                    ✨ Custom Measure: {item.measurements.chest}&quot; Chest · {item.measurements.shoulder}&quot; Shoulder · {item.measurements.waist}&quot; Waist
                  </div>
                )}
                <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--green-700)', marginTop: '8px' }}>
                  £{(item.product.sale_price_gbp || item.product.base_price_gbp) * item.quantity}
                </div>
              </div>

              <button
                onClick={() => removeFromCart(idx)}
                style={{ background: 'none', border: 'none', color: 'var(--slate-400)', cursor: 'pointer', padding: '8px' }}
                aria-label="Remove Item"
              >
                <Trash2 size={20} />
              </button>
            </div>
          ))}
        </div>

        {/* Order Summary & Checkout Form */}
        <div
          style={{
            background: 'var(--white)',
            border: '1px solid var(--cream-300)',
            borderRadius: 'var(--radius-xl)',
            padding: '30px',
            boxShadow: 'var(--shadow-3d-card)',
          }}
        >
          <h2 style={{ fontSize: '1.4rem', color: 'var(--green-900)', marginBottom: '20px' }}>
            Order Summary
          </h2>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', fontSize: '0.95rem' }}>
            <span>Subtotal</span>
            <strong>£{subtotal}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', fontSize: '0.95rem' }}>
            <span>Worldwide DHL Express</span>
            <strong style={{ color: 'var(--green-700)' }}>FREE (Complimentary)</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', fontSize: '0.95rem' }}>
            <span>Bespoke Pattern Cut</span>
            <strong style={{ color: 'var(--green-700)' }}>INCLUDED</strong>
          </div>

          <div style={{ borderTop: '1px solid var(--cream-300)', paddingTop: '16px', display: 'flex', justifyContent: 'space-between', fontSize: '1.3rem', fontWeight: 700, color: 'var(--green-900)', marginBottom: '24px' }}>
            <span>Total</span>
            <span>£{subtotal}</span>
          </div>

          {isCheckingOut ? (
            <form onSubmit={handlePlaceOrder} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input
                type="text"
                placeholder="Full Name"
                required
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--cream-300)' }}
              />
              <input
                type="email"
                placeholder="Email Address"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--cream-300)' }}
              />
              <input
                type="tel"
                placeholder="Phone / WhatsApp"
                required
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--cream-300)' }}
              />
              <input
                type="text"
                placeholder="Delivery Address"
                required
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--cream-300)' }}
              />

              {(['city','country','postalCode'] as const).map(key => (
                <label key={key}>{key === 'postalCode' ? 'Postal code' : key === 'city' ? 'City' : 'Country'}
                  <input required value={formData[key]} onChange={e => setFormData({...formData,[key]:e.target.value})} />
                </label>
              ))}
              {checkoutError && <p role="alert">{checkoutError}</p>}
              <button
                disabled={submitting} type="submit"
                className="btn-3d-primary"
                style={{ padding: '14px', fontSize: '1rem', width: '100%', justifyContent: 'center', marginTop: '10px' }}
              >
                {submitting ? 'Saving order…' : `Place order (£${subtotal})`}
              </button>
            </form>
          ) : (
            <button
              onClick={() => setIsCheckingOut(true)}
              className="btn-3d-primary"
              style={{ width: '100%', padding: '14px', fontSize: '1rem', justifyContent: 'center' }}
            >
              Proceed to Luxury Checkout <ArrowRight size={18} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
