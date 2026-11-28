'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { getJournalPosts, deleteJournalPost } from '@/lib/db/journal';
import { JournalPost } from '@/lib/types';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  ExternalLink,
  FileText,
} from 'lucide-react';

export default function AdminPostsPage() {
  const [posts, setPosts] = useState<JournalPost[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');

  const [error, setError] = useState('');
  const loadPosts = async () => {
    const data = await getJournalPosts(true);
    setPosts([...data].sort((a, b) => (b.published_at || '').localeCompare(a.published_at || '')));
  };

  useEffect(() => {
    loadPosts().catch(() => setError('Could not load posts. Refresh to try again.'));
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm('Permanently delete this post?')) return;
    try {
      await deleteJournalPost(id);
      await loadPosts();
    } catch { setError('Could not delete this post. Refresh the list and try again.'); }
  };

  const filtered = posts.filter((p) => {
    const matchesSearch =
      !search ||
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      (p.category || '').toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || (p.status || 'published') === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const publishedCount = posts.filter((p) => (p.status || 'published') === 'published').length;
  const draftCount = posts.length - publishedCount;

  return (
    <div style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#162923', margin: 0 }}>
            Blog posts
          </h1>
          <p style={{ color: '#666', fontSize: '13px', marginTop: '4px' }}>
            {publishedCount} published · {draftCount} draft{draftCount === 1 ? '' : 's'}. Published posts appear instantly at{' '}
            <Link href="/journal" target="_blank" style={{ color: '#162923', fontWeight: 700 }}>/journal</Link>.
          </p>
        </div>
        <Link
          href="/admin/posts/new"
          style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#162923', color: '#C9A84C', padding: '11px 20px', borderRadius: '10px', fontSize: '13px', fontWeight: 800, border: '1px solid #C9A84C', cursor: 'pointer' }}
        >
          <Plus size={15} /> Add post
        </Link>
      </div>

      {/* Toolbar */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '18px', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '220px' }}>
          <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#999' }} />
          <input
            type="text"
            placeholder="Search posts by title or category…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '100%', padding: '10px 12px 10px 36px', borderRadius: '10px', border: '1px solid #E5E0D8', fontSize: '13px' }}
          />
        </div>
        {(['all', 'published', 'draft'] as const).map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            style={{ padding: '10px 16px', borderRadius: '10px', border: '1px solid #162923', background: statusFilter === s ? '#162923' : '#fff', color: statusFilter === s ? '#C9A84C' : '#162923', fontWeight: 700, fontSize: '12px', cursor: 'pointer', textTransform: 'capitalize' }}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Posts table */}
      <div style={{ background: '#fff', border: '1px solid #E5E0D8', borderRadius: '16px', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#F9F7F2', textAlign: 'left', color: '#777', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              <th style={{ padding: '12px 16px' }}>Title</th>
              <th style={{ padding: '12px 16px' }}>Category</th>
              <th style={{ padding: '12px 16px' }}>Author</th>
              <th style={{ padding: '12px 16px' }}>Date</th>
              <th style={{ padding: '12px 16px' }}>Status</th>
              <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} style={{ padding: '36px', textAlign: 'center', color: '#999' }}>
                  <FileText size={28} style={{ margin: '0 auto 8px', display: 'block' }} />
                  No posts found. Click “Add post” to write your first story.
                </td>
              </tr>
            )}
            {filtered.map((post) => (
              <tr key={post.id} style={{ borderTop: '1px solid #F4F1EA' }}>
                <td style={{ padding: '12px 16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <img
                      src={post.cover_image_url || post.featured_image_url || '/uploads/2026/05/craftsmanship.jpg'}
                      alt=""
                      style={{ width: '52px', height: '38px', objectFit: 'cover', borderRadius: '6px', flexShrink: 0 }}
                    />
                    <div>
                      <div style={{ fontWeight: 700, color: '#162923' }}>{post.title}</div>
                      <div style={{ fontSize: '11px', color: '#999' }}>/{post.slug}</div>
                    </div>
                  </div>
                </td>
                <td style={{ padding: '12px 16px', color: '#555' }}>{post.category || '—'}</td>
                <td style={{ padding: '12px 16px', color: '#555' }}>{post.author || post.author_name || '—'}</td>
                <td style={{ padding: '12px 16px', color: '#555', whiteSpace: 'nowrap' }}>{post.published_at}</td>
                <td style={{ padding: '12px 16px' }}>
                  <span
                    style={{
                      fontSize: '10px',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      padding: '3px 10px',
                      borderRadius: '20px',
                      background: (post.status || 'published') === 'published' ? '#E8F5E9' : '#FFF8E1',
                      color: (post.status || 'published') === 'published' ? '#1B5E20' : '#8A6D2B',
                      border: `1px solid ${(post.status || 'published') === 'published' ? '#C8E6C9' : '#F0E0B0'}`,
                    }}
                  >
                    {post.status || 'published'}
                  </span>
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                    {post.status !== 'draft' && <Link
                      href={`/journal/${post.slug}`}
                      target="_blank"
                      title="View on storefront"
                      style={{ background: '#F4F9F5', border: '1px solid #C8E6C9', color: '#162923', padding: '6px 10px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: 700, textDecoration: 'none' }}
                    >
                      <ExternalLink size={12} /> View
                    </Link>}
                    <Link
                      href={`/admin/posts/${encodeURIComponent(post.id)}`}
                      style={{ background: '#F4F9F5', border: '1px solid #C8E6C9', color: '#162923', padding: '6px 10px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      <Edit3 size={12} /> Edit
                    </Link>
                    <button
                      onClick={() => handleDelete(post.id)}
                      style={{ background: '#FFF5F5', border: '1px solid #FEB2B2', color: '#C53030', padding: '6px 10px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      <Trash2 size={12} /> Trash
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {error && <p role="alert">{error}</p>}
    </div>
  );
}
