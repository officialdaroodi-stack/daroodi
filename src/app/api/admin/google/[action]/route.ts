import { randomBytes } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth-server';
import { origin } from '@/lib/seo';
import { canManageUsers } from '@/lib/rbac';
import { accessToken, callback, configured, forgetConnection, googleChoices, GoogleError, googleToken, readConnection, saveConnection, scopes } from '@/lib/google/connection';
import { emptyProperties, type GoogleProperties } from '@/lib/google/types';
import { fetchReports } from '@/lib/google/reports';

type Context = { params: Promise<{action: string}> };
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
const cookieName = 'daroodi-google-state';
const settings = (result: string) => NextResponse.redirect(origin + '/admin/settings?google=' + result, 303);
const cookie = { httpOnly: true, sameSite: 'lax' as const, secure: true, path: '/api/admin/google', maxAge: 600 };

async function handle(request: NextRequest, { params }: Context) {
  const { action } = await params;
  const user = await getCurrentUser();
  if (!user) return json({error:'Sign in to view Google reports.'},401);
  const manager = canManageUsers(user.role);
  const reader = manager || ['marketing_admin','finance_manager'].includes(user.role);
  if (!reader || (!['reports','status'].includes(action) && !manager)) return json({error:'Your role does not have access to this Google reporting action.'},403);
  const write = ['properties','disconnect','connect'].includes(action);
  if (request.method !== (write ? 'POST' : 'GET')) return json({error:'Method not available.'},405);
  const formOrigin = request.headers.get('origin');
  const host = request.headers.get('host');
  const servedOrigin = host && request.nextUrl.protocol + '//' + host;
  if (write && (!formOrigin || (formOrigin !== origin && formOrigin !== servedOrigin))) return json({error:'Open Tracking settings and try again.'},403);
  try {
    if (action === 'connect') {
      if (!configured()) return json({error:'Google OAuth setup is required in your hosting settings.'},409);
      if (formOrigin !== origin) return NextResponse.redirect(origin + '/admin/settings?google=use-domain',303);
      const state = randomBytes(32).toString('hex');
      const params = new URLSearchParams({ client_id: process.env.GOOGLE_REPORTS_CLIENT_ID!, redirect_uri: callback, response_type: 'code',
        scope: scopes.join(' '), access_type: 'offline', prompt: 'consent', state, include_granted_scopes: 'true' });
      const res = NextResponse.redirect('https://accounts.google.com/o/oauth2/v2/auth?' + params,303);
      res.cookies.set(cookieName, user.id + ':' + state, cookie);
      return res;
    }
    if (action === 'callback') {
      const state = request.nextUrl.searchParams.get('state');
      const valid = state && request.cookies.get(cookieName)?.value === user.id + ':' + state;
      let result = 'declined';
      if (valid && configured() && request.nextUrl.searchParams.has('code')) {
        try {
          const token = await googleToken({ code: request.nextUrl.searchParams.get('code')!, grant_type: 'authorization_code', redirect_uri: callback });
          if (token.refresh_token) { await saveConnection({ refresh: token.refresh_token, properties: emptyProperties }); result = 'connected'; }
        } catch { result = 'failed'; }
      }
      const response = settings(result);
      response.cookies.set(cookieName,'',{...cookie,maxAge:0});
      return response;
    }
    const connection = await readConnection();
    if (action === 'status') return json({ configured: configured(), connected: !!connection, manager, properties: connection?.properties ?? emptyProperties });
    if (action === 'disconnect') { await forgetConnection(); return json({ok:true}); }
    if (!connection || !configured()) return json({error:'Connect Google in Tracking settings to see reports.'},409);
    const token = await accessToken(connection);
    if (action === 'reports') {
      const days = Number(request.nextUrl.searchParams.get('days') || '28');
      if (![7,28,90].includes(days)) return json({error:'Choose a supported reporting period.'},400);
      return json(await fetchReports(token, connection.properties, days));
    }
    if (action === 'choices' || action === 'properties') {
      const options = await googleChoices(token);
      if (action === 'choices') return json(options);
      const input = await request.json();
      const properties = { ...emptyProperties };
      for (const key of Object.keys(properties) as (keyof GoogleProperties)[]) {
        const id = input?.[key];
        if (typeof id !== 'string' || (id && id !== connection.properties[key] && !options.choices[key].some(item => item.id === id))) return json({ error:'Select a property listed by Google.' },400);
        properties[key] = id;
      }
      await saveConnection({ ...connection, properties }); return json({ ok:true });
    }
    return json({error:'Unknown Google reporting action.'},404);
  } catch (error) { return json({error:error instanceof GoogleError ? error.message : 'Could not load Google reporting. Try again.'},502); }
}
export const GET = handle;
export const POST = handle;
