'use client';

import { useState } from 'react';

export function ProductGallery({ title, featured, gallery, availability }: { title: string; featured: string; gallery: string[]; availability: string }) {
  const photos = [...new Set([featured, ...(gallery || [])].filter(Boolean))];
  const [selected, setSelected] = useState(0);
  const [failed, setFailed] = useState<string[]>([]);
  const current = photos[selected];
  const label = (url: string, index: number) => url.split('?')[0].endsWith('-details.webp')
    ? 'Product details and pricing sheet' : index === 0 ? 'Featured photo' : 'Product photo ' + (index + 1);
  return <div className="daroodi-gallery-col">
    <div className="daroodi-main-image-wrap">
      {selected === 0 && <span className="daroodi-sale-badge">{availability}</span>}
      {current && !failed.includes(current) ? <a href={current} target="_blank" rel="noreferrer" aria-label={'Open full-size ' + label(current, selected).toLowerCase()}>
        <img src={current} alt={title + ' — ' + label(current, selected)} fetchPriority="high"
          onError={() => setFailed(prev => [...prev, current])} />
      </a> : <p>Photo unavailable</p>}
    </div>
    {photos.length > 1 && <div className="daroodi-thumbnails" aria-label="Product gallery">
      {photos.map((url, i) => <button type="button" key={url} onClick={() => setSelected(i)} aria-pressed={i === selected}
        aria-label={label(url, i)} className={'daroodi-thumb' + (i === selected ? ' active' : '')}>
        <img src={url} alt="" loading="lazy" />
      </button>)}
    </div>}
  </div>;
}
