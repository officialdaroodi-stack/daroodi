'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { names, emptyProperties, type ConnectionStatus, type GoogleProperties, type GoogleReport, type Metric, type Choices } from '@/lib/google/types';

async function resource<T>(action: string, options?: RequestInit): Promise<T> {
  const r = await fetch('/api/admin/google/' + action, { cache: 'no-store', ...options });
  if (!r.headers.get('content-type')?.includes('application/json')) throw Error('Sign in again to access Google reports.');
  const data = await r.json();
  if (!r.ok) throw Error(data.error || 'Google reporting is unavailable.');
  return data;
}
const keys = Object.keys(names) as (keyof GoogleProperties)[];
function display(metric: Metric) {
  if (metric.format === 'money') return new Intl.NumberFormat('en-GB', {style:'currency', currency:'GBP'}).format(metric.value);
  return metric.value.toLocaleString('en-GB',{maximumFractionDigits: metric.format ? 2 : 0}) + (metric.format === 'percent' ? '%' : '');
}
function friendly(error: unknown) { return error instanceof Error ? error.message : 'Could not load reports.'; }

export function GoogleReports() {
  const [days, setDays] = useState(28);
  const [report, setReport] = useState<GoogleReport | null>(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    resource<GoogleReport>('reports?days=' + days, {signal: controller.signal})
      .then(result => { if (!controller.signal.aborted) setReport(result); })
      .catch(err => { if (!controller.signal.aborted) setError(friendly(err)); });
    return () => controller.abort();
  },[days,retry]);
  function reload(period: number) { setReport(null); setError(''); setDays(period); setRetry(i => i+1); }
  return <div className="google-reports">
    <header className="admin-page-heading"><div><h1>Website traffic</h1><p>Google search, website visitors and advertising earnings for Daroodi.</p></div>
      <Link href="/admin/settings#google-reports" className="btn-3d-secondary">Google connections</Link></header>
    <label className="google-period">Reporting period <select value={days} onChange={e => reload(Number(e.target.value))}>
      {[7,28,90].map(n => <option key={n} value={n}>Last {n} complete days</option>)}</select></label>
    {error && <p role="status">{error} <button onClick={() => reload(days)}>Refresh</button></p>}
    {!error && !report && <p role="status">Loading Google reports…</p>}
    {report && <><p>{report.start} to {report.end}</p>{keys.map(key => {
      const section = report[key];
      const max = Math.max(1, ...(section.trend ?? []).map(x => x.value));
      return <section className="google-card" key={key}><h2>{names[key]}</h2>
        {section.message && <p>{section.message}</p>}
        {section.metrics && <dl className="google-metrics">{section.metrics.map(m => <div key={m.label}><dt>{m.label}</dt><dd>{display(m)}</dd></div>)}</dl>}
        {!!section.trend?.length && <details><summary>Daily search clicks</summary><div className="google-trend">{section.trend.map(x => <div key={x.date}><time>{x.date}</time><meter aria-label={'Clicks on ' + x.date} min={0} max={max} value={x.value} /><span>{x.value}</span></div>)}</div></details>}
        {!!section.rows?.length && <div className="cms-report"><table><thead><tr>{section.columns?.map(c => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>{section.rows.map((row,i) => <tr key={i}>{row.map((cell,j) => <td key={j}>{cell}</td>)}</tr>)}</tbody></table></div>}
      </section>;
    })}</>}
  </div>;
}

export function GoogleConnections() {
  const [state, setState] = useState<ConnectionStatus | null>(null);
  const [choices, setChoices] = useState<Choices | null>(null);
  const [propertyErrors, setPropertyErrors] = useState<Partial<GoogleProperties>>({});
  const [selection, setSelection] = useState<GoogleProperties>(emptyProperties);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const options = {signal: controller.signal};
    (async () => {
      const s = await resource<ConnectionStatus>('status',options);
      if (controller.signal.aborted) return;
      setState(s); setSelection(s.properties);
      const result = new URLSearchParams(location.search).get('google');
      if (result === 'declined' || result === 'failed') setError('Google authorization did not finish. Connect again to continue.');
      if (result === 'use-domain') setMessage('Connect from the main Daroodi website below.');
      if (s.connected && s.manager) {
        const data = await resource<{ choices: Choices; errors: Partial<GoogleProperties> }>('choices',options);
        if (!controller.signal.aborted) { setChoices(data.choices); setPropertyErrors(data.errors); }
      }
    })().catch(e => { if (!controller.signal.aborted) setError(friendly(e)); });
    return () => controller.abort();
  },[]);
  async function save(disconnect = false) {
    if (disconnect && !window.confirm('Disconnect Google reporting for this store?')) return;
    setBusy(true); setError(''); setMessage('');
    try {
      await resource(disconnect ? 'disconnect' : 'properties',{method:'POST', headers:{'Content-Type':'application/json'},body:JSON.stringify(selection)});
      setState(s => s && {...s, connected: !disconnect, properties: disconnect ? emptyProperties : selection });
      if (disconnect) { setSelection(emptyProperties); setChoices(null); }
      setMessage(disconnect ? 'Google reporting disconnected.' : 'Reporting properties saved.');
    } catch (e) { setError(friendly(e)); }
    finally { setBusy(false); }
  }
  return <section className="google-card google-settings" id="google-reports"><h2>Google reporting</h2>
    <p>Connect the Google account that can read this store’s Search Console, Analytics and AdSense reports.</p>
    {error && <p role="alert">{error}</p>}{message && <p role="status">{message}</p>}
    {!state && !error && <p>Checking connection…</p>}
    {state && !state.manager && <p>A store administrator manages the Google connection.</p>}
    {state?.manager && <>
      {!state.configured && <details open><summary>Set up Google sign-in</summary><p>In Google Cloud, enable Search Console API, Google Analytics Admin API, Google Analytics Data API and AdSense Management API. Create a Web application OAuth client and register this redirect URL.</p>
        <code>https://www.daroodi.com/api/admin/google/callback</code>
        <p>Save the client ID and secret in Vercel as <code>GOOGLE_REPORTS_CLIENT_ID</code> and <code>GOOGLE_REPORTS_CLIENT_SECRET</code>, then redeploy.</p></details>}
      {state.configured && <form method="post" action="/api/admin/google/connect"><button type="submit">{state.connected ? 'Reconnect Google' : 'Connect Google'}</button></form>}
      {state.connected && <>
        {choices && <form onSubmit={e => { e.preventDefault(); void save(); }}>
          {keys.map(key => <label key={key}>{names[key]}<select value={selection[key]} onChange={e => setSelection({...selection,[key]:e.target.value})}>
            <option value="">Choose a property</option>
            {selection[key] && !choices[key].some(c => c.id === selection[key]) && <option value={selection[key]}>{selection[key]}</option>}
            {choices[key].map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
            {propertyErrors[key] || (!choices[key].length && 'No eligible properties were returned for this Google account.')}</label>)}
          <button disabled={busy} type="submit">Save reporting properties</button></form>}
        <button type="button" disabled={busy} onClick={() => save(true)}>Disconnect Google</button>
      </>}
    </>}
    <Link href="/admin/analytics">Open website traffic →</Link>
  </section>;
}
