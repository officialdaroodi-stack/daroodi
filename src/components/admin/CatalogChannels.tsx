'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { catalogChannels, CatalogChannel, catalogSettingsKey, feedPath } from '@/lib/catalog';

const info = {
  facebook: { name:'Facebook and Instagram', destination:'Meta Commerce Manager', href:'https://business.facebook.com/commerce/', instructions:'Open your catalog in Commerce Manager. In Data sources, add a data feed, choose a scheduled feed and paste this link.' },
  tiktok: { name:'TikTok', destination:'TikTok Ads Manager', href:'https://ads.tiktok.com/', instructions:'Open Catalogs in TikTok Ads Manager. Choose your catalog, add a data source with a feed schedule, and paste this link.' },
};
export function CatalogChannels() {
  const [installed,setInstalled] = useState<Record<string,boolean> | null>(null);
  const [busy,setBusy] = useState('');
  const [message,setMessage] = useState('');
  useEffect(() => {
    createClient().from('site_settings').select('key,value').in('key',catalogChannels.map(catalogSettingsKey)).then(({data,error}) => {
      if (error) setMessage('Could not load catalog settings. Refresh this page to try again.');
      else setInstalled(Object.fromEntries(data.map(row => [row.key,row.value?.enabled === true])));
    });
  },[]);
  async function toggle(channel: CatalogChannel, enabled: boolean) {
    setBusy(channel); setMessage('');
    const key = catalogSettingsKey(channel);
    try {
      const {error} = await createClient().from('site_settings').upsert({key,value:{enabled},updated_at:new Date().toISOString()}).select('key').single();
      if (error) throw error;
      setInstalled(prev => ({...prev,[key]:enabled}));
      setMessage(enabled ? 'Feed enabled. Add the link in your business account to start syncing.' : 'Feed disabled. Products already imported are managed in your business account.');
    } catch { setMessage('Could not change the feed. Check your settings access and try again.'); }
    finally { setBusy(''); }
  }
  return <section className="cms-panel catalog-channels"><h2>Catalog plugins</h2>
    <p>Share published products, prices and stock with your sales channels. Each platform fetches updates on the schedule you choose there.</p>
    {catalogChannels.map(c => {
      const channel = info[c], enabled = installed?.[catalogSettingsKey(c)] === true;
      const address = typeof window !== 'undefined' ? new URL(feedPath(c),window.location.origin).href : '';
      return <section key={c}><h3>{channel.name}</h3>
        <button type="button" className="btn-3d-secondary" disabled={!installed || !!busy} onClick={() => toggle(c,!enabled)}>
          {enabled ? 'Disable' : 'Enable'} {channel.name} feed</button>
        {enabled && <><p>{channel.instructions}</p><label>Product feed URL<input readOnly value={address} onFocus={e => e.target.select()} /></label>
          <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(address); setMessage('Feed link copied.'); } catch {setMessage('Select the feed URL and copy it.');} }}>Copy feed link</button>
          {' · '}<a href={feedPath(c)} target="_blank">View feed</a>{' · '}<a href={channel.href} target="_blank" rel="noreferrer">Open {channel.destination} ↗</a></>}
      </section>;
    })}
    <p role="status">{message || (!installed ? 'Loading catalog settings…' : '')}</p>
  </section>;
}
