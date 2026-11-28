'use client';

import React, { useState, useEffect } from 'react';
import { getProducts, saveProduct, deleteProduct } from '@/lib/db/products';
import { createClient } from '@/lib/supabase/client';
import { PHOTO_ACCEPT, PHOTO_HELP, uploadProductPhoto } from '@/lib/product-photos';
import { INITIAL_COLLECTIONS } from '@/lib/mockData';
import { Product, ProductColor, ProductFAQ } from '@/lib/types';
import {
  Plus,
  Trash2,
  X,
  Upload,
  Loader2,
} from 'lucide-react';

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [activeTab, setActiveTab] = useState<'general' | 'acf' | 'accordions' | 'media'>('general');

  // Form State
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [collectionId, setCollectionId] = useState('col-platinum');
  const [basePrice, setBasePrice] = useState(1450);
  const [regularPrice, setRegularPrice] = useState<string | number>(1650);
  const [salePrice, setSalePrice] = useState<string | number>(1450);
  const [description, setDescription] = useState('');
  const [featuredImage, setFeaturedImage] = useState('');
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [uploading, setUploading] = useState('');
  const [saving, setSaving] = useState(false);
  const [photoStatus, setPhotoStatus] = useState('');
  const [photoErrors, setPhotoErrors] = useState<string[]>([]);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const busy = Boolean(uploading) || saving;
  const [stockStatus, setStockStatus] = useState<Product['stock_status']>('in_stock');
  const [stockQty, setStockQty] = useState(5);
  const [leadTime, setLeadTime] = useState(4);

  // ACF & Tailoring Specs
  const [fabricComp, setFabricComp] = useState('100% Italian Silk Micro-Velvet (520 GSM)');
  const [embroideryTech, setEmbroideryTech] = useState('Hand Zardozi with Metallic Gold Bullion');
  const [embroideryHours, setEmbroideryHours] = useState(120);
  const [careInstructions, setCareInstructions] = useState('Specialist Dry Clean Only.');
  const [colors, setColors] = useState<ProductColor[]>([]);
  const [newColorName, setNewColorName] = useState('');
  const [newColorHex, setNewColorHex] = useState('#C9A84C');

  // Accordion Content Data
  const [accDescription, setAccDescription] = useState('');
  const [accSizing, setAccSizing] = useState('');
  const [accCare, setAccCare] = useState('');
  const [faqs, setFaqs] = useState<ProductFAQ[]>([]);
  const [newFaqQ, setNewFaqQ] = useState('');
  const [newFaqA, setNewFaqA] = useState('');

  useEffect(() => {
    let active = true;
    getProducts().then(
      products => { if (active) setProducts(products); },
      () => { if (active) setNotice('Could not load products. Refresh the page to try again.'); }
    ).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const openEditor = () => {
    setActiveTab('general');
    setNewGalleryUrl('');
    setPhotoErrors([]);
    setPhotoStatus('');
    setFormError('');
    setNotice('');
    setNewColorName('');
    setNewFaqQ('');
    setNewFaqA('');
    setShowModal(true);
  };

  const handleOpenAdd = () => {
    setEditingProduct(null);
    setTitle('');
    setSlug('');
    setCollectionId('col-platinum');
    setBasePrice(1450);
    setRegularPrice(1650);
    setSalePrice(1450);
    setDescription('');
    setFeaturedImage('');
    setGalleryImages([]);
    setColors([]);
    setFaqs([]);
    setAccDescription('');
    setAccSizing('');
    setAccCare('');
    setFabricComp('100% Italian Silk Micro-Velvet (520 GSM)');
    setEmbroideryTech('Hand Zardozi with Metallic Gold Bullion');
    setEmbroideryHours(120);
    setCareInstructions('Specialist Dry Clean Only.');
    setStockStatus('in_stock');
    setStockQty(5);
    setLeadTime(4);
    openEditor();
  };

  const handleOpenEdit = (p: Product) => {
    setEditingProduct(p);
    setTitle(p.title);
    setSlug(p.slug);
    setCollectionId(p.collection_id);
    setBasePrice(p.base_price_gbp);
    setRegularPrice(p.regular_price_gbp ?? '');
    setSalePrice(p.sale_price_gbp ?? '');
    setDescription(p.description);
    setFeaturedImage(p.featured_image_url);
    setGalleryImages(p.gallery_images ?? []);
    setFabricComp(p.acf_meta?.fabric_composition ?? '');
    setEmbroideryTech(p.acf_meta?.embroidery_technique ?? '');
    setEmbroideryHours(p.acf_meta?.embroidery_hours ?? 0);
    setCareInstructions(p.acf_meta?.care_instructions ?? '');
    setColors(p.acf_meta?.product_colors ?? []);
    setAccDescription(p.acf_meta?.accordion_description ?? '');
    setAccSizing(p.acf_meta?.accordion_sizing ?? '');
    setAccCare(p.acf_meta?.accordion_care ?? '');
    setFaqs(p.acf_meta?.product_faqs ?? []);
    setStockStatus(p.stock_status);
    setStockQty(p.stock_quantity ?? 0);
    setLeadTime(p.lead_time_weeks);
    openEditor();
  };

  const handleDelete = async (id: string) => {
    if (confirm('Delete this product from the store?')) {
      try {
        await deleteProduct(id);
        setProducts(await getProducts());
      } catch {
        setNotice('Could not delete this product. Refresh the list and try again.');
      }
    }
  };

  const handleAddColor = () => {
    if (!newColorName) return;
    setColors([...colors, { name: newColorName, hex: newColorHex }]);
    setNewColorName('');
  };

  const handleRemoveColor = (idx: number) => {
    setColors(colors.filter((_, i) => i !== idx));
  };

  const handleAddFaq = () => {
    if (!newFaqQ || !newFaqA) return;
    setFaqs([...faqs, { question: newFaqQ, answer: newFaqA }]);
    setNewFaqQ('');
    setNewFaqA('');
  };

  const handleRemoveFaq = (idx: number) => {
    setFaqs(faqs.filter((_, i) => i !== idx));
  };

  const handleAddGalleryImage = () => {
    if (!newGalleryUrl) return;
    setGalleryImages([...galleryImages, newGalleryUrl]);
    setNewGalleryUrl('');
  };

  const handleRemoveGalleryImage = (idx: number) => {
    setGalleryImages(galleryImages.filter((_, i) => i !== idx));
  };

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>, main: boolean) => {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = '';
    if (!files.length || busy) return;

    setPhotoErrors([]);
    setPhotoStatus('');
    setFormError('');
    const errors: string[] = [];
    let uploaded = 0;
    const client = createClient();
    try {
      for (const file of files) {
        setUploading(`Uploading ${file.name}…`);
        try {
          const { url } = await uploadProductPhoto(client, file);
          if (main) setFeaturedImage(url);
          else setGalleryImages(previous => [...previous, url]);
          uploaded++;
        } catch (error) {
          const reason = error instanceof Error ? error.message : 'Try again.';
          errors.push(`${file.name} — ${reason}`);
        }
      }
      if (uploaded) {
        setPhotoStatus(`${uploaded} ${uploaded === 1 ? 'photo' : 'photos'} uploaded. Save the product to show your changes in the store.`);
      }
      setPhotoErrors(errors);
    } finally {
      setUploading('');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!title.trim()) {
      setFormError('Enter a product name before saving.');
      setActiveTab('general');
      return;
    }
    if (!featuredImage.trim()) {
      setFormError('Choose a main photo before saving.');
      setActiveTab('media');
      return;
    }
    setFormError('');
    setSaving(true);
    const finalSlug = slug.trim() || title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

    const prodToSave: Product = {
      id: editingProduct ? editingProduct.id : `prod-${crypto.randomUUID()}`,
      slug: finalSlug,
      title,
      collection_id: collectionId,
      base_price_gbp: Number(basePrice),
      regular_price_gbp: regularPrice === '' ? null : Number(regularPrice),
      sale_price_gbp: salePrice === '' ? null : Number(salePrice),
      description,
      featured_image_url: featuredImage,
      gallery_images: galleryImages,
      stock_status: stockStatus,
      stock_quantity: stockQty,
      is_featured: editingProduct?.is_featured ?? true,
      lead_time_weeks: Number(leadTime),
      acf_meta: {
        ...editingProduct?.acf_meta,
        fabric_composition: fabricComp,
        embroidery_technique: embroideryTech,
        embroidery_hours: Number(embroideryHours),
        care_instructions: careInstructions,
        product_colors: colors,
        product_faqs: faqs,
        accordion_description: accDescription,
        accordion_sizing: accSizing,
        accordion_care: accCare,
        product_highlights: editingProduct ? editingProduct.acf_meta?.product_highlights : [
          { highlight: `${embroideryHours}+ hours of imperial hand needlework` },
          { highlight: 'Full floating horsehair canvas construction' },
          { highlight: 'Guaranteed bespoke custom fit drafting' },
        ],
      },
      created_at: editingProduct?.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    try {
      const saved = await saveProduct(prodToSave);
      setProducts(previous => editingProduct
        ? previous.map(product => product.id === saved.id ? saved : product)
        : [saved, ...previous]);
      setShowModal(false);
      setEditingProduct(null);
      setNotice(`Saved “${title}”.`);
    } catch (error) {
      const code = error && typeof error === 'object' && 'code' in error ? error.code : '';
      setFormError(code === '23505'
        ? 'This product address is already in use. Choose another address under Product details.'
        : 'Could not save the product. Your changes are still here. Check your connection and editing permissions, then try again.');
    } finally {
      setSaving(false);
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

        <button
          onClick={handleOpenAdd}
          style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#162923', color: '#C9A84C', padding: '12px 22px', borderRadius: '12px', fontWeight: 700, fontSize: '13px', border: '1px solid #C9A84C', cursor: 'pointer' }}
        >
          <Plus size={16} /> Add product
        </button>
      </div>

      {notice && <p role="status">{notice}</p>}
      {/* Products Grid Table */}
      <div style={{ background: '#FFFFFF', borderRadius: '18px', border: '1px solid #E5E0D8', overflow: 'hidden', boxShadow: '0 4px 14px rgba(0,0,0,0.03)' }}>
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
                    src={prod.featured_image_url}
                    alt={prod.title}
                    style={{ width: '50px', height: '62px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #E5E0D8' }}
                  />
                  <div>
                    <strong style={{ color: '#162923', display: 'block', fontSize: '14px' }}>{prod.title}</strong>
                    <span style={{ fontSize: '11px', color: '#888' }}>/{prod.slug}</span>
                  </div>
                </td>
                <td style={{ padding: '14px 16px' }}>
                  <span style={{ background: '#162923', color: '#C9A84C', padding: '4px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase' }}>
                    {INITIAL_COLLECTIONS.find(collection => collection.id === prod.collection_id)?.tier || 'Unassigned'}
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
                  <div style={{ fontSize: '12px' }}>{prod.acf_meta?.embroidery_technique || 'Hand Zardozi'}</div>
                  <div style={{ fontSize: '11px', color: '#888' }}>{prod.acf_meta?.embroidery_hours || 100} hours needlework</div>
                </td>
                <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                  <button
                    onClick={() => handleOpenEdit(prod)}
                    style={{ background: '#F4F9F5', color: '#162923', border: '1px solid #C8E6C9', padding: '6px 12px', borderRadius: '8px', cursor: 'pointer', fontWeight: 700, marginRight: '8px' }}
                  >
                    Edit
                  </button>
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

      {/* ─── FULL WOOCOMMERCE PRODUCT EDITOR MODAL ────────────────── */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 99999, padding: '20px' }}>
          <div style={{ background: '#FFFFFF', width: '100%', maxWidth: '900px', maxHeight: '90vh', borderRadius: '24px', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 25px 60px rgba(0,0,0,0.3)' }}>
            
            {/* Modal Header */}
            <div style={{ background: '#162923', color: '#FFFFFF', padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 800, margin: 0, color: '#C9A84C' }}>
                  {editingProduct ? `Edit product — ${editingProduct.title}` : 'Add product'}
                </h2>
              </div>
              <button aria-label="Close product editor" disabled={busy} onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}>
                <X size={22} />
              </button>
            </div>

            {/* Navigation Tabs */}
            <div style={{ display: 'flex', borderBottom: '1px solid #E5E0D8', background: '#F8F6F3' }}>
              <button
                type="button"
                onClick={() => setActiveTab('general')}
                style={{ padding: '14px 20px', border: 'none', borderBottom: activeTab === 'general' ? '3px solid #162923' : '3px solid transparent', background: activeTab === 'general' ? '#FFFFFF' : 'transparent', fontWeight: 700, fontSize: '13px', color: activeTab === 'general' ? '#162923' : '#666', cursor: 'pointer' }}
              >
                Product details
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('acf')}
                style={{ padding: '14px 20px', border: 'none', borderBottom: activeTab === 'acf' ? '3px solid #162923' : '3px solid transparent', background: activeTab === 'acf' ? '#FFFFFF' : 'transparent', fontWeight: 700, fontSize: '13px', color: activeTab === 'acf' ? '#162923' : '#666', cursor: 'pointer' }}
              >
                Fabric and care
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('accordions')}
                style={{ padding: '14px 20px', border: 'none', borderBottom: activeTab === 'accordions' ? '3px solid #162923' : '3px solid transparent', background: activeTab === 'accordions' ? '#FFFFFF' : 'transparent', fontWeight: 700, fontSize: '13px', color: activeTab === 'accordions' ? '#162923' : '#666', cursor: 'pointer' }}
              >
                Descriptions and FAQs
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('media')}
                style={{ padding: '14px 20px', border: 'none', borderBottom: activeTab === 'media' ? '3px solid #162923' : '3px solid transparent', background: activeTab === 'media' ? '#FFFFFF' : 'transparent', fontWeight: 700, fontSize: '13px', color: activeTab === 'media' ? '#162923' : '#666', cursor: 'pointer' }}
              >
                Photos
              </button>
            </div>

            {/* Form Body */}
            <form onSubmit={handleSave} style={{ padding: '24px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
              
              {/* TAB 1: General */}
              {activeTab === 'general' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Product name</label>
                    <input aria-label="Product name" type="text" required value={title} onChange={(e) => setTitle(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8', fontSize: '14px' }} />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Product address</label>
                      <input type="text" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="Leave blank to use the product name" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8', fontSize: '13px' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Collection</label>
                      <select value={collectionId} onChange={(e) => setCollectionId(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8', fontSize: '13px' }}>
                        {INITIAL_COLLECTIONS.map(c => (
                          <option key={c.id} value={c.id}>{c.title} ({c.tier})</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Selling price (£)</label>
                      <input type="number" step="0.01" required value={basePrice} onChange={(e) => setBasePrice(Number(e.target.value))} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Regular price before discount (£)</label>
                      <input type="number" step="0.01" value={regularPrice} onChange={(e) => setRegularPrice(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Sale Price (£)</label>
                      <input type="number" step="0.01" value={salePrice} onChange={(e) => setSalePrice(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8' }} />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Stock Status</label>
                      <select value={stockStatus} onChange={e => setStockStatus(e.target.value as Product['stock_status'])} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8' }}>
                        <option value="in_stock">In Stock (Ready to Ship)</option>
                        <option value="made_to_order">Made to Order</option>
                        <option value="out_of_stock">Out of Stock</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Stock Quantity</label>
                      <input type="number" value={stockQty} onChange={(e) => setStockQty(Number(e.target.value))} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Lead Time (Weeks)</label>
                      <input type="number" value={leadTime} onChange={(e) => setLeadTime(Number(e.target.value))} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8' }} />
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Short Description</label>
                    <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8' }} />
                  </div>
                </div>
              )}

              {/* TAB 2: ACF & Fabric Specs */}
              {activeTab === 'acf' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Fabric Composition</label>
                      <input type="text" value={fabricComp} onChange={(e) => setFabricComp(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Embroidery Technique</label>
                      <input type="text" value={embroideryTech} onChange={(e) => setEmbroideryTech(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8' }} />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Hours of hand embroidery</label>
                      <input type="number" value={embroideryHours} onChange={(e) => setEmbroideryHours(Number(e.target.value))} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Care Instructions</label>
                      <input type="text" value={careInstructions} onChange={(e) => setCareInstructions(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8' }} />
                    </div>
                  </div>

                  {/* Color Swatches Manager */}
                  <div style={{ border: '1px solid #E5E0D8', borderRadius: '12px', padding: '16px', background: '#FAFAFA' }}>
                    <label style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '10px' }}>Color Swatches</label>
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '12px' }}>
                      {colors.map((c, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#FFFFFF', padding: '6px 12px', borderRadius: '50px', border: '1px solid #E5E0D8' }}>
                          <span style={{ width: '16px', height: '16px', borderRadius: '50%', background: c.hex, display: 'inline-block' }} />
                          <span style={{ fontSize: '12px', fontWeight: 600 }}>{c.name}</span>
                          <button type="button" onClick={() => handleRemoveColor(i)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#999' }}>×</button>
                        </div>
                      ))}
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input type="text" placeholder="Color Name (e.g. Royal Maroon)" value={newColorName} onChange={(e) => setNewColorName(e.target.value)} style={{ flex: 1, padding: '8px 12px', borderRadius: '8px', border: '1px solid #E5E0D8', fontSize: '12px' }} />
                      <input type="color" value={newColorHex} onChange={(e) => setNewColorHex(e.target.value)} style={{ width: '42px', height: '36px', border: 'none', borderRadius: '6px', cursor: 'pointer' }} />
                      <button type="button" onClick={handleAddColor} style={{ padding: '8px 16px', background: '#162923', color: '#fff', borderRadius: '8px', fontSize: '12px', fontWeight: 700, border: 'none', cursor: 'pointer' }}>Add Color</button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: Accordions & FAQs */}
              {activeTab === 'accordions' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>How the garment is made</label>
                    <textarea rows={3} value={accDescription} onChange={(e) => setAccDescription(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Sizing and fit guide</label>
                    <textarea rows={2} value={accSizing} onChange={(e) => setAccSizing(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>How to care for the garment</label>
                    <textarea rows={2} value={accCare} onChange={(e) => setAccCare(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8' }} />
                  </div>

                  {/* FAQ Manager */}
                  <div style={{ border: '1px solid #E5E0D8', borderRadius: '12px', padding: '16px', background: '#FAFAFA' }}>
                    <label style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '8px' }}>Product FAQs</label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px' }}>
                      {faqs.map((f, idx) => (
                        <div key={idx} style={{ background: '#fff', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8', display: 'flex', justifyContent: 'space-between' }}>
                          <div>
                            <strong>Q: {f.question}</strong>
                            <p style={{ margin: '4px 0 0', color: '#666', fontSize: '12px' }}>A: {f.answer}</p>
                          </div>
                          <button type="button" onClick={() => handleRemoveFaq(idx)} style={{ background: 'none', border: 'none', color: '#C53030', cursor: 'pointer' }}>×</button>
                        </div>
                      ))}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <input type="text" placeholder="Question..." value={newFaqQ} onChange={(e) => setNewFaqQ(e.target.value)} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #E5E0D8', fontSize: '12px' }} />
                      <input type="text" placeholder="Answer..." value={newFaqA} onChange={(e) => setNewFaqA(e.target.value)} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #E5E0D8', fontSize: '12px' }} />
                      <button type="button" onClick={handleAddFaq} style={{ padding: '8px', background: '#162923', color: '#fff', borderRadius: '8px', fontSize: '12px', fontWeight: 700, border: 'none', cursor: 'pointer', alignSelf: 'flex-start' }}>Add FAQ</button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: Media & Gallery */}
              {activeTab === 'media' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  {/* Featured Image */}
                  <div style={{ background: '#FAF8F5', border: '1px solid #E5E0D8', borderRadius: '12px', padding: '16px' }}>
                    <label style={{ fontSize: '13px', fontWeight: 800, color: '#162923', display: 'block', marginBottom: '8px' }}>
                      Main photo
                    </label>
                    <div style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
                      {featuredImage && (
                        <div style={{ position: 'relative', width: '90px', height: '115px', borderRadius: '8px', overflow: 'hidden', border: '2px solid #C9A84C', flexShrink: 0, boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
                          <img src={featuredImage} alt="Main photo preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </div>
                      )}
                      <div style={{ flex: 1, minWidth: '240px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <input
                            type="text"
                            placeholder="Paste a photo link"
                            value={featuredImage}
                            aria-label="Main photo link"
                            disabled={busy}
                            onChange={(e) => setFeaturedImage(e.target.value)}
                            style={{ flex: 1, padding: '9px 12px', borderRadius: '8px', border: '1px solid #E5E0D8', fontSize: '12px' }}
                          />
                          <label
                            style={{
                              padding: '9px 16px',
                              background: '#162923',
                              color: '#C9A84C',
                              borderRadius: '8px',
                              fontSize: '12px',
                              fontWeight: 700,
                              cursor: uploading ? 'wait' : 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                            Upload main photo
                            <input
                              type="file"
                              accept={PHOTO_ACCEPT}
                              aria-label="Upload main photo"
                              onChange={event => handleUpload(event, true)}
                              disabled={busy}
                              className="photo-file-input"
                            />
                          </label>
                        </div>
                        <span style={{ fontSize: '11px', color: '#666' }}>
                          {PHOTO_HELP} You can also paste a photo link.
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Gallery Images */}
                  <div style={{ background: '#FAF8F5', border: '1px solid #E5E0D8', borderRadius: '12px', padding: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                      <div>
                        <label style={{ fontSize: '13px', fontWeight: 800, color: '#162923', display: 'block' }}>
                          Gallery photos ({galleryImages.length})
                        </label>
                        <span style={{ fontSize: '11px', color: '#666' }}>
                          Add more photos to show other angles and details.
                        </span>
                      </div>
                      <label
                        style={{
                          padding: '9px 16px',
                          background: '#C9A84C',
                          color: '#0F241E',
                          borderRadius: '8px',
                          fontSize: '12px',
                          fontWeight: 800,
                          cursor: uploading ? 'wait' : 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          boxShadow: '0 2px 6px rgba(201, 168, 76, 0.3)',
                        }}
                      >
                        {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                        Upload gallery photos
                        <input
                          type="file"
                          accept={PHOTO_ACCEPT}
                          multiple
                          aria-label="Upload gallery photos"
                          onChange={event => handleUpload(event, false)}
                          disabled={busy}
                          className="photo-file-input"
                        />
                      </label>
                    </div>

                    {/* Thumbnails grid */}
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '14px', minHeight: '80px', padding: '10px', background: '#fff', borderRadius: '8px', border: '1px dashed #DDD7CD' }}>
                      {galleryImages.length === 0 ? (
                        <div style={{ width: '100%', textAlign: 'center', padding: '16px', color: '#999', fontSize: '12px' }}>
                          No gallery photos yet.
                        </div>
                      ) : (
                        galleryImages.map((img, idx) => (
                          <div
                            key={idx}
                            style={{
                              position: 'relative',
                              width: '85px',
                              height: '110px',
                              borderRadius: '8px',
                              overflow: 'hidden',
                              border: '1px solid #E5E0D8',
                              boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
                            }}
                          >
                            <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            <button
                              type="button"
                              onClick={() => handleRemoveGalleryImage(idx)}
                              title="Remove photo from gallery"
                              style={{
                                position: 'absolute',
                                top: '4px',
                                right: '4px',
                                background: 'rgba(200, 30, 30, 0.85)',
                                color: '#fff',
                                borderRadius: '50%',
                                width: '20px',
                                height: '20px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                border: 'none',
                                fontSize: '13px',
                                fontWeight: 800,
                                cursor: 'pointer',
                              }}
                            >
                              ×
                            </button>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Manual URL input fallback */}
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        type="text"
                        placeholder="Paste a gallery photo link"
                        value={newGalleryUrl}
                        onChange={(e) => setNewGalleryUrl(e.target.value)}
                        style={{ flex: 1, padding: '8px 12px', borderRadius: '8px', border: '1px solid #E5E0D8', fontSize: '12px' }}
                      />
                      <button
                        type="button"
                        onClick={handleAddGalleryImage}
                        style={{ padding: '8px 16px', background: '#162923', color: '#fff', borderRadius: '8px', fontSize: '12px', fontWeight: 700, border: 'none', cursor: 'pointer' }}
                      >
                        Add photo link
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div aria-live="polite">
                {uploading || photoStatus}
              </div>
              {photoErrors.length > 0 && (
                <ul role="alert">{photoErrors.map((error, index) => <li key={index}>{error}</li>)}</ul>
              )}
              {formError && <p role="alert">{formError}</p>}

              {/* Modal Footer */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '20px', paddingTop: '16px', borderTop: '1px solid #E5E0D8' }}>
                <button type="button" disabled={busy} onClick={() => setShowModal(false)} style={{ padding: '12px 24px', borderRadius: '12px', border: '1px solid #E5E0D8', background: '#fff', fontWeight: 700, cursor: 'pointer' }}>Cancel</button>
                <button type="submit" disabled={busy} style={{ padding: '12px 32px', borderRadius: '12px', background: '#162923', color: '#C9A84C', fontWeight: 800, border: 'none', cursor: 'pointer' }}>{saving ? 'Saving…' : 'Save product'}</button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}
