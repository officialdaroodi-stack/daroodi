import 'server-only';
import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';
import { createAdminClient } from '@/lib/supabase/admin';
import { origin } from '@/lib/seo';
import type { GoogleProperties, Choices } from './types';
import { emptyProperties } from './types';

const settingKey = 'google_reporting_connection';
export const callback = origin + '/api/admin/google/callback';
export const scopes = ['webmasters.readonly', 'analytics.readonly', 'adsense.readonly'].map(s => 'https://www.googleapis.com/auth/' + s);
export const configured = () => Boolean(process.env.GOOGLE_REPORTS_CLIENT_ID && process.env.GOOGLE_REPORTS_CLIENT_SECRET);
type Connection = { refresh: string; properties: GoogleProperties };
export class GoogleError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

// Store only authenticated ciphertext. The encryption key stays in the server environment.
function key() {
  return createHmac('sha256', process.env.SUPABASE_SERVICE_ROLE_KEY!).update('daroodi-google-reporting-v1').digest();
}

export async function readConnection(): Promise<Connection | null> {
  const { data, error } = await createAdminClient().from('site_settings').select('value').eq('key', settingKey).maybeSingle();
  if (error) throw new Error('Could not read connection settings.');
  if (!data) return null;
  const [iv, tag, ciphertext] = String(data.value.sealed).split('.').map(v => Buffer.from(v, 'base64url'));
  const decipher = createDecipheriv('aes-256-gcm', key(), iv);
  decipher.setAAD(Buffer.from(settingKey)); decipher.setAuthTag(tag);
  return JSON.parse(Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8'));
}

export async function saveConnection(connection: Connection) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  cipher.setAAD(Buffer.from(settingKey));
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(connection)), cipher.final()]);
  const sealed = [iv, cipher.getAuthTag(), encrypted].map(b => b.toString('base64url')).join('.');
  const { error } = await createAdminClient().from('site_settings').upsert({ key: settingKey, value: { sealed }, updated_at: new Date().toISOString() });
  if (error) throw new Error('Could not save the Google connection.');
}

export async function forgetConnection() {
  const { error } = await createAdminClient().from('site_settings').delete().eq('key', settingKey);
  if (error) throw new Error('Could not remove connection.');
}

export async function googleJson<T>(url: string, token: string, body?: object): Promise<T> {
  const res = await fetch(url, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + token, ...(body && { 'Content-Type': 'application/json' }) },
    body: body ? JSON.stringify(body) : undefined, cache: 'no-store', signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw new GoogleError(res.status, res.status === 403 ? 'Google denied access. Check the API and property permissions.' :
    res.status === 429 ? 'Google’s reporting quota was reached. Try again later.' : 'Google could not return this report. Try again or reconnect.');
  return res.json();
}

export async function googleToken(params: Record<string,string>): Promise<{ access_token: string; refresh_token?: string }> {
  const response = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(12000),
    body: new URLSearchParams({ client_id: process.env.GOOGLE_REPORTS_CLIENT_ID!, client_secret: process.env.GOOGLE_REPORTS_CLIENT_SECRET!, ...params }) });
  if (!response.ok) throw new GoogleError(response.status, 'Google authorization expired or was declined. Reconnect Google in Tracking settings.');
  return response.json();
}

export const accessToken = async (connection: Connection) => (await googleToken({ grant_type: 'refresh_token', refresh_token: connection.refresh })).access_token;

export async function googleChoices(token: string) {
  const choices: Choices = { search: [], analytics: [], adsense: [] };
  const errors: Partial<GoogleProperties> = {};
  const tasks = {
    async search() {
      const r = await googleJson<{siteEntry?: {siteUrl: string; permissionLevel: string}[]}>('https://www.googleapis.com/webmasters/v3/sites', token);
      const hosts = ['www.daroodi.com', 'daroodi.com'];
      return (r.siteEntry ?? []).filter(s => s.permissionLevel !== 'siteUnverifiedUser' && (
        s.siteUrl === 'sc-domain:daroodi.com' || hosts.some(h => s.siteUrl === 'https://' + h + '/')
      )).map(s => ({ id: s.siteUrl, name: s.siteUrl }));
    },
    async analytics() {
      const result: Choices['analytics'] = [];
      let page = '';
      do {
        const url = new URL('https://analyticsadmin.googleapis.com/v1beta/accountSummaries');
        url.searchParams.set('pageSize', '200');
        if (page) url.searchParams.set('pageToken', page);
        const r = await googleJson<{accountSummaries?: {propertySummaries?: {property: string; displayName: string}[]}[]; nextPageToken?: string}>(url.href, token);
        for (const account of r.accountSummaries ?? []) for (const p of account.propertySummaries ?? []) result.push({ id: p.property, name: p.displayName });
        page = r.nextPageToken || '';
      } while (page);
      return result;
    },
    async adsense() {
      const result: Choices['adsense'] = [];
      let page = '';
      do {
        const url = new URL('https://adsense.googleapis.com/v2/accounts');
        if (page) url.searchParams.set('pageToken',page);
        const r = await googleJson<{accounts?: {name: string; displayName?: string}[]; nextPageToken?: string}>(url.href, token);
        for (const a of r.accounts ?? []) result.push({ id: a.name, name: a.displayName || a.name });
        page = r.nextPageToken || '';
      } while (page);
      return result;
    },
  };
  await Promise.all((Object.keys(emptyProperties) as (keyof GoogleProperties)[]).map(async name => {
    try { choices[name] = await tasks[name](); }
    catch (error) { errors[name] = error instanceof GoogleError ? error.message : 'Google could not list these properties.'; }
  }));
  return { choices, errors };
}
