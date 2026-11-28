'use client';

import { useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Markdown from 'react-markdown';
import { JournalPost } from '@/lib/types';
import { saveJournalPost } from '@/lib/db/journal';
import { createClient } from '@/lib/supabase/client';
import { PHOTO_ACCEPT, PHOTO_HELP, uploadProductPhoto } from '@/lib/product-photos';

export function PostEditor({ post, author }: { post: JournalPost | null; author: string }) {
  const router = useRouter();
  const body = useRef<HTMLTextAreaElement>(null);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    title: post?.title ?? '', slug: post?.slug ?? '', content: post?.content_markdown || post?.content || '',
    excerpt: post?.excerpt ?? '', cover: post?.cover_image_url || post?.featured_image_url || '',
    category: post?.category ?? '', tags: (post?.tags ?? []).join(', '), author: post?.author || post?.author_name || author,
    date: post?.published_at?.slice(0, 10) ?? '', readTime: String(post?.read_time_mins ?? ''),
    seoTitle: post?.seo_title ?? '', seoDescription: post?.seo_description ?? '',
  });
  function set(field: keyof typeof form, value: string) {
    setForm(previous => ({ ...previous, [field]: value }));
  }
  function format(before: string, after = '', fallback = 'Text') {
    const input = body.current;
    if (!input) return;
    const start = input.selectionStart, end = input.selectionEnd;
    const selected = form.content.slice(start, end) || fallback;
    set('content', form.content.slice(0, start) + before + selected + after + form.content.slice(end));
    requestAnimationFrame(() => { input.focus(); input.setSelectionRange(start + before.length, start + before.length + selected.length); });
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const status = ((event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value === 'published' ? 'published' : 'draft';
    const slug = form.slug.trim() || form.title.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'');
    if (!slug || /[\s/?#]/.test(slug)) { setError('Choose a post address without spaces, slashes or question marks.'); return; }
    if (status === 'published' && !form.content.trim()) { setError('Write the post before publishing.'); return; }
    setBusy('Saving…'); setError('');
    try {
      await saveJournalPost({
        id: post?.id ?? `post-${crypto.randomUUID()}`, slug, status, title: form.title.trim(),
        excerpt: form.excerpt.trim(), content: form.content, content_markdown: form.content,
        author: form.author.trim(), author_name: form.author.trim(), category: form.category.trim(),
        tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
        read_time_mins: Number(form.readTime) || Math.max(1, Math.ceil(form.content.split(/\s+/).length / 200)),
        cover_image_url: form.cover, featured_image_url: form.cover,
        published_at: post?.published_at?.slice(0,10) === form.date ? post.published_at : form.date || new Date().toISOString(),
        seo_title: form.seoTitle, seo_description: form.seoDescription,
      });
      router.push('/admin/posts'); router.refresh();
    } catch (cause) {
      setError(cause && typeof cause === 'object' && 'code' in cause && cause.code === '23505'
        ? 'That post address is in use. Choose another address.' : 'Could not save this post. Your edits are still here. Try again.');
    } finally { setBusy(''); }
  }
  async function upload(file?: File) {
    if (!file) return;
    setBusy('Uploading…'); setError('');
    try { set('cover', (await uploadProductPhoto(createClient(), file, 'journal')).url); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not upload this photo.'); }
    finally { setBusy(''); }
  }
  return <div className="cms-workspace">
    <Link href="/admin/posts">← Blog posts</Link>
    <h1>{post ? 'Edit post' : 'Add post'}</h1>
    <form onSubmit={save} className="cms-editor-layout">
      <section className="cms-panel cms-writing">
        <label>Post title<input required value={form.title} onChange={e => set('title', e.target.value)} /></label>
        <div className="editor-tools">
          <button type="button" disabled={preview} onClick={() => format('\n## ', '', 'Heading')}>Heading</button>
          <button type="button" disabled={preview} onClick={() => format('**', '**')}>Bold</button>
          <button type="button" disabled={preview} onClick={() => format('*', '*')}>Italic</button>
          <button type="button" disabled={preview} onClick={() => format('\n- ', '', 'List item')}>List</button>
          <button type="button" disabled={preview} onClick={() => format('[', '](https://)', 'Link text')}>Link</button>
          <button type="button" aria-pressed={preview} onClick={() => setPreview(!preview)}>{preview ? 'Back to writing' : 'Preview'}</button>
        </div>
        {preview ? <article className="cms-preview"><h2>{form.title}</h2><Markdown>{form.content}</Markdown></article>
          : <label>Post content<textarea aria-label="Post content" ref={body} rows={14} value={form.content} onChange={e => set('content', e.target.value)} /></label>}
        <label>Post summary<textarea rows={3} value={form.excerpt} onChange={e => set('excerpt', e.target.value)} /></label>
        <details><summary>Search result preview</summary>
          <label>Search result title<input value={form.seoTitle} onChange={e => set('seoTitle', e.target.value)} /></label>
          <label>Search result description<textarea value={form.seoDescription} onChange={e => set('seoDescription', e.target.value)} /></label>
        </details>
      </section>
      <aside className="cms-panel cms-sidebar">
        <h2>Publishing</h2>
        <p>{post?.status === 'published' ? 'Published' : 'Draft'}</p>
        <button type="submit" value="published" className="btn-3d-primary" disabled={!!busy}>{post?.status === 'published' ? 'Update post' : 'Publish post'}</button>
        <button type="submit" value="draft" className="btn-3d-secondary" disabled={!!busy}>{post?.status === 'published' ? 'Move to draft' : 'Save draft'}</button>
        {busy && <p role="status">{busy}</p>}{error && <p role="alert">{error}</p>}
        <label>Post address<input value={form.slug} placeholder="Use the title" onChange={e => set('slug', e.target.value)} /></label>
        <label>Publication date<input type="date" max={new Date().toISOString().slice(0,10)} value={form.date} onChange={e => set('date', e.target.value)} /></label>
        <label>Author<input value={form.author} onChange={e => set('author', e.target.value)} /></label>
        <label>Category<input value={form.category} onChange={e => set('category', e.target.value)} /></label>
        <label>Tags (comma separated)<input value={form.tags} onChange={e => set('tags', e.target.value)} /></label>
        <label>Reading time (minutes)<input type="number" min="1" placeholder="Calculate from content" value={form.readTime} onChange={e => set('readTime', e.target.value)} /></label>
        <label>Cover photo link<input value={form.cover} onChange={e => set('cover', e.target.value)} /></label>
        {form.cover && <img src={form.cover} alt="Cover preview" width="180" />}
        <label>Upload cover photo<input type="file" accept={PHOTO_ACCEPT} disabled={!!busy} onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; void upload(file); }} /></label>
        <small>{PHOTO_HELP}</small>
      </aside>
    </form>
  </div>;
}
