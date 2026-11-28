'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Upload, Loader2 } from 'lucide-react';
import { Product, Collection, ProductFAQ, ProductColor } from '@/lib/types';
import { createClient } from '@/lib/supabase/client';
import { PHOTO_ACCEPT, PHOTO_HELP, uploadProductPhoto } from '@/lib/product-photos';
import { saveProduct } from '@/lib/db/products';

export function ProductEditor({ product: editingProduct, collections }: { product: Product | null; collections: Collection[] }) {
  const router = useRouter();
  const [status, setStatus] = useState<'draft' | 'published'>(editingProduct?.status ?? 'draft');
  const [sku, setSku] = useState(editingProduct?.sku ?? '');
  const [featured, setFeatured] = useState(editingProduct?.is_featured ?? false);
  const [tags, setTags] = useState((editingProduct?.tags ?? []).join(', '));
  const [categories, setCategories] = useState((editingProduct?.categories ?? []).join(', '));
  const [activeTab, setActiveTab] = useState<'general' | 'acf' | 'accordions' | 'media'>('general');

  const [seoTitle, setSeoTitle] = useState(editingProduct?.acf_meta?.seo_title ?? '');
  const [seoDescription, setSeoDescription] = useState(editingProduct?.acf_meta?.seo_description ?? '');

  // Form State
  const [title, setTitle] = useState(editingProduct?.title ?? '');
  const [slug, setSlug] = useState(editingProduct?.slug ?? '');
  const [collectionId, setCollectionId] = useState(editingProduct ? editingProduct.collection_id ?? '' : collections[0]?.id ?? '');
  const [basePrice, setBasePrice] = useState<string | number>(editingProduct?.base_price_gbp ?? '');
  const [regularPrice, setRegularPrice] = useState<string | number>(editingProduct?.regular_price_gbp ?? '');
  const [salePrice, setSalePrice] = useState<string | number>(editingProduct?.sale_price_gbp ?? '');
  const [description, setDescription] = useState(editingProduct?.description ?? '');
  const [featuredImage, setFeaturedImage] = useState(editingProduct?.featured_image_url ?? '');
  const [galleryImages, setGalleryImages] = useState<string[]>(editingProduct?.gallery_images ?? []);
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [uploading, setUploading] = useState('');
  const [saving, setSaving] = useState(false);
  const [photoStatus, setPhotoStatus] = useState('');
  const [photoErrors, setPhotoErrors] = useState<string[]>([]);
  const [formError, setFormError] = useState('');
  const busy = Boolean(uploading) || saving;
  const [stockStatus, setStockStatus] = useState<Product['stock_status']>(editingProduct?.stock_status ?? 'in_stock');
  const [stockQty, setStockQty] = useState<number | ''>(editingProduct?.stock_quantity ?? '');
  const [leadTime, setLeadTime] = useState(editingProduct?.lead_time_weeks ?? 0);

  // ACF & Tailoring Specs
  const [fabricComp, setFabricComp] = useState(editingProduct?.acf_meta?.fabric_composition ?? '');
  const [embroideryTech, setEmbroideryTech] = useState(editingProduct?.acf_meta?.embroidery_technique ?? '');
  const [embroideryHours, setEmbroideryHours] = useState(editingProduct?.acf_meta?.embroidery_hours ?? 0);
  const [careInstructions, setCareInstructions] = useState(editingProduct?.acf_meta?.care_instructions ?? '');
  const [colors, setColors] = useState<ProductColor[]>(editingProduct?.acf_meta?.product_colors ?? []);
  const [newColorName, setNewColorName] = useState('');
  const [newColorHex, setNewColorHex] = useState('#C9A84C');

  // Accordion Content Data
  const [accDescription, setAccDescription] = useState(editingProduct?.acf_meta?.accordion_description ?? '');
  const [accSizing, setAccSizing] = useState(editingProduct?.acf_meta?.accordion_sizing ?? '');
  const [accCare, setAccCare] = useState(editingProduct?.acf_meta?.accordion_care ?? '');
  const [faqs, setFaqs] = useState<ProductFAQ[]>(editingProduct?.acf_meta?.product_faqs ?? []);
  const [newFaqQ, setNewFaqQ] = useState('');
  const [newFaqA, setNewFaqA] = useState('');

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

  function moveGalleryPhoto(index: number, offset: number) {
    setGalleryImages(current => {
      const destination = index + offset;
      if (destination < 0 || destination >= current.length) return current;
      const ordered = [...current];
      [ordered[index], ordered[destination]] = [ordered[destination], ordered[index]];
      return ordered;
    });
  }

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
    if (status === 'published' && !featuredImage.trim()) {
      setFormError('Choose a main photo before saving.');
      setActiveTab('media');
      return;
    }
    if (status === 'published' && (basePrice === '' || Number(basePrice) <= 0)) {
      setFormError('Enter a selling price before publishing.');
      setActiveTab('general');
      return;
    }
    const finalSlug = slug.trim() || title.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
    if (!finalSlug || /[\s/?#]/.test(finalSlug)) {
      setFormError('Choose a product address without spaces or slashes.');
      setActiveTab('general');
      return;
    }
    setFormError('');
    setSaving(true);

    const prodToSave: Product = {
      id: editingProduct ? editingProduct.id : `prod-${crypto.randomUUID()}`,
      slug: finalSlug,
      title,
      collection_id: collectionId || null,
      base_price_gbp: Number(basePrice),
      regular_price_gbp: regularPrice === '' ? null : Number(regularPrice),
      sale_price_gbp: salePrice === '' ? null : Number(salePrice),
      description,
      featured_image_url: featuredImage,
      gallery_images: galleryImages,
      stock_status: stockStatus,
      stock_quantity: stockQty === '' ? null : stockQty,
      status, sku: sku.trim(), is_featured: featured,
      tags: tags.split(',').map(tag => tag.trim()).filter(Boolean),
      categories: categories.split(',').map(category => category.trim()).filter(Boolean),
      lead_time_weeks: Number(leadTime),
      acf_meta: {
        ...editingProduct?.acf_meta,
        seo_title: seoTitle.trim(), seo_description: seoDescription.trim(),
        fabric_composition: fabricComp,
        embroidery_technique: embroideryTech,
        embroidery_hours: Number(embroideryHours),
        care_instructions: careInstructions,
        product_colors: colors,
        product_faqs: faqs,
        accordion_description: accDescription,
        accordion_sizing: accSizing,
        accordion_care: accCare,
      },
      created_at: editingProduct?.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    try {
      await saveProduct(prodToSave, editingProduct ? editingProduct.updated_at ?? null : undefined);
      router.push('/admin/products');
      router.refresh();
    } catch (error) {
      const code = error && typeof error === 'object' && 'code' in error ? error.code : '';
      setFormError(code === '23505'
        ? 'This product address is already in use. Choose another address under Product details.'
        : code === 'PGRST116' ? 'The product changed since you opened it. Reload the editor to see the latest version.'
        : 'Could not save the product. Your changes are still here. Check your connection and editing permissions, then try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="cms-workspace">
      <Link href="/admin/products">← Products</Link>
      <h1>{editingProduct ? 'Edit product' : 'Add product'}</h1>
      <form onSubmit={handleSave} className="cms-editor-layout">
        <section className="cms-panel product-editor">
            {/* Navigation Tabs */}
            <div className="editor-tabs" style={{ display: 'flex', borderBottom: '1px solid #E5E0D8', background: '#F8F6F3' }}>
              <button
                type="button"
                aria-pressed={activeTab === 'general'} onClick={() => setActiveTab('general')}
                style={{ padding: '14px 20px', border: 'none', borderBottom: activeTab === 'general' ? '3px solid #162923' : '3px solid transparent', background: activeTab === 'general' ? '#FFFFFF' : 'transparent', fontWeight: 700, fontSize: '13px', color: activeTab === 'general' ? '#162923' : '#666', cursor: 'pointer' }}
              >
                Product details
              </button>
              <button
                type="button"
                aria-pressed={activeTab === 'acf'} onClick={() => setActiveTab('acf')}
                style={{ padding: '14px 20px', border: 'none', borderBottom: activeTab === 'acf' ? '3px solid #162923' : '3px solid transparent', background: activeTab === 'acf' ? '#FFFFFF' : 'transparent', fontWeight: 700, fontSize: '13px', color: activeTab === 'acf' ? '#162923' : '#666', cursor: 'pointer' }}
              >
                Fabric and care
              </button>
              <button
                type="button"
                aria-pressed={activeTab === 'accordions'} onClick={() => setActiveTab('accordions')}
                style={{ padding: '14px 20px', border: 'none', borderBottom: activeTab === 'accordions' ? '3px solid #162923' : '3px solid transparent', background: activeTab === 'accordions' ? '#FFFFFF' : 'transparent', fontWeight: 700, fontSize: '13px', color: activeTab === 'accordions' ? '#162923' : '#666', cursor: 'pointer' }}
              >
                Descriptions and FAQs
              </button>
              <button
                type="button"
                aria-pressed={activeTab === 'media'} onClick={() => setActiveTab('media')}
                style={{ padding: '14px 20px', border: 'none', borderBottom: activeTab === 'media' ? '3px solid #162923' : '3px solid transparent', background: activeTab === 'media' ? '#FFFFFF' : 'transparent', fontWeight: 700, fontSize: '13px', color: activeTab === 'media' ? '#162923' : '#666', cursor: 'pointer' }}
              >
                Photos
              </button>
            </div>

          <div className="editor-fields">
              {/* TAB 1: General */}
              {activeTab === 'general' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div>
                    <label htmlFor="product-title" style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Product name</label>
                    <input id="product-title" aria-label="Product name" type="text" required value={title} onChange={(e) => setTitle(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8', fontSize: '14px' }} />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label htmlFor="product-slug" style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Product address</label>
                      <input id="product-slug" type="text" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="Leave blank to use the product name" style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8', fontSize: '13px' }} />
                    </div>
                    <div>
                      <label htmlFor="product-collectionId" style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Collection</label>
                      <select id="product-collectionId" value={collectionId} onChange={(e) => setCollectionId(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8', fontSize: '13px' }}>
                        <option value="">Unassigned</option>
                        {collections.map(c => (
                          <option key={c.id} value={c.id}>{c.title} ({c.tier})</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                    <div>
                      <label htmlFor="product-basePrice" style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Selling price (£)</label>
                      <input id="product-basePrice" type="number" min="0" step="0.01" value={basePrice} onChange={(e) => setBasePrice(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8' }} />
                    </div>
                    <div>
                      <label htmlFor="product-regularPrice" style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Regular price before discount (£)</label>
                      <input id="product-regularPrice" type="number" step="0.01" value={regularPrice} onChange={(e) => setRegularPrice(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8' }} />
                    </div>
                    <div>
                      <label htmlFor="product-salePrice" style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Sale Price (£)</label>
                      <input id="product-salePrice" type="number" step="0.01" value={salePrice} onChange={(e) => setSalePrice(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8' }} />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                    <div>
                      <label htmlFor="product-stockStatus" style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Stock Status</label>
                      <select id="product-stockStatus" value={stockStatus} onChange={e => setStockStatus(e.target.value as Product['stock_status'])} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8' }}>
                        <option value="in_stock">In Stock (Ready to Ship)</option>
                        <option value="made_to_order">Made to Order</option>
                        <option value="out_of_stock">Out of Stock</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="product-stockQty" style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Stock Quantity</label>
                      <input id="product-stockQty" type="number" value={stockQty} onChange={(e) => setStockQty(e.target.value === '' ? '' : Number(e.target.value))} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8' }} />
                    </div>
                    <div>
                      <label htmlFor="product-leadTime" style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Lead Time (Weeks)</label>
                      <input id="product-leadTime" type="number" value={leadTime} onChange={(e) => setLeadTime(Number(e.target.value))} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8' }} />
                    </div>
                  </div>

                  <div className="cms-fields">
                    <label>SKU<input value={sku} onChange={e => setSku(e.target.value)} /></label>
                    <label>Categories (comma separated)<input value={categories} onChange={e => setCategories(e.target.value)} /></label>
                    <label>Tags (comma separated)<input value={tags} onChange={e => setTags(e.target.value)} /></label>
                  </div>
                  <div>
                    <label htmlFor="product-description" style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Short Description</label>
                    <textarea id="product-description" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8' }} />
                  </div>
                </div>
              )}

              {/* TAB 2: ACF & Fabric Specs */}
              {activeTab === 'acf' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label htmlFor="product-fabricComp" style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Fabric Composition</label>
                      <input id="product-fabricComp" type="text" value={fabricComp} onChange={(e) => setFabricComp(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8' }} />
                    </div>
                    <div>
                      <label htmlFor="product-embroideryTech" style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Embroidery Technique</label>
                      <input id="product-embroideryTech" type="text" value={embroideryTech} onChange={(e) => setEmbroideryTech(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8' }} />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label htmlFor="product-embroideryHours" style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Hours of hand embroidery</label>
                      <input id="product-embroideryHours" type="number" value={embroideryHours} onChange={(e) => setEmbroideryHours(Number(e.target.value))} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8' }} />
                    </div>
                    <div>
                      <label htmlFor="product-careInstructions" style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Care Instructions</label>
                      <input id="product-careInstructions" type="text" value={careInstructions} onChange={(e) => setCareInstructions(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8' }} />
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
                    <label htmlFor="product-accDescription" style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>How the garment is made</label>
                    <textarea id="product-accDescription" rows={3} value={accDescription} onChange={(e) => setAccDescription(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8' }} />
                  </div>
                  <div>
                    <label htmlFor="product-accSizing" style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>Sizing and fit guide</label>
                    <textarea id="product-accSizing" rows={2} value={accSizing} onChange={(e) => setAccSizing(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8' }} />
                  </div>
                  <div>
                    <label htmlFor="product-accCare" style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>How to care for the garment</label>
                    <textarea id="product-accCare" rows={2} value={accCare} onChange={(e) => setAccCare(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #E5E0D8' }} />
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
                          Put the matching pricing and details sheet first, then add other views.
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

                    {galleryImages.length === 0 ? <p>No gallery photos yet.</p> :
                      <ol className="editor-gallery">
                        {galleryImages.map((img, idx) => (
                          <li key={img + idx}>
                            <img src={img} alt={'Gallery photo ' + (idx + 1)} />
                            <div>
                              <button type="button" aria-label={'Move photo ' + (idx + 1) + ' earlier'} disabled={busy || idx === 0} onClick={() => moveGalleryPhoto(idx, -1)}>Earlier</button>
                              <button type="button" aria-label={'Move photo ' + (idx + 1) + ' later'} disabled={busy || idx === galleryImages.length - 1} onClick={() => moveGalleryPhoto(idx, 1)}>Later</button>
                              <button type="button" aria-label={'Remove photo ' + (idx + 1)} disabled={busy} onClick={() => handleRemoveGalleryImage(idx)}>Remove</button>
                            </div>
                          </li>
                        ))}
                      </ol>}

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

          </div>
        </section>
        <aside className="cms-panel cms-sidebar">
          <h2>Publishing</h2>
          <label>Status<select aria-label="Status" value={status} onChange={e => setStatus(e.target.value as typeof status)}>
            <option value="draft">Draft</option><option value="published">Published</option>
          </select></label>
          <label><input type="checkbox" checked={featured} onChange={e => setFeatured(e.target.checked)} /> Featured product</label>
          <button className="btn-3d-primary" type="submit" disabled={busy}>{saving ? 'Saving…' : status === 'draft' ? 'Save draft' : editingProduct?.status === 'published' ? 'Update product' : 'Publish product'}</button>
          {editingProduct?.status === 'published' && <Link href={`/shop/${editingProduct.slug}`} target="_blank">View in store ↗</Link>}
          <Link href="/admin/products">Cancel</Link>
          <details><summary>Search appearance</summary>
            <label>Search result title<input value={seoTitle} placeholder={title} onChange={event => setSeoTitle(event.target.value)} /></label>
            <label>Search description<textarea rows={3} value={seoDescription} placeholder={description} onChange={event => setSeoDescription(event.target.value)} /></label>
            <small>Leave these blank to use the product name and description.</small>
          </details>
        </aside>
      </form>
    </div>
  );
}
