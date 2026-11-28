'use client';

import { useState, type CSSProperties } from 'react';

export function CatalogPhoto({ src, alt, style }: { src?: string | null; alt: string; style?: CSSProperties }) {
  const [failedUrl, setFailedUrl] = useState('');
  if (!src || src === failedUrl) return <span className="catalog-photo-unavailable">Photo unavailable</span>;
  return <img src={src} alt={alt} style={style} loading="lazy" onError={() => setFailedUrl(src)} />;
}
