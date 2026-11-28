import 'server-only';
import { googleJson, GoogleError } from './connection';
import type { GoogleProperties, GoogleReport, ReportSection } from './types';

type SearchRow = { keys?: string[]; clicks: number; impressions: number; ctr: number; position: number };
type GaRow = { dimensionValues?: {value: string}[]; metricValues: {value: string}[] };
type AdsenseRow = { cells: {value: string}[] };

export async function fetchReports(token: string, properties: GoogleProperties, days: number): Promise<GoogleReport> {
  const yesterday = new Date();
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const end = yesterday.toISOString().slice(0,10);
  const first = new Date(yesterday);
  first.setUTCDate(first.getUTCDate() - days + 1);
  const start = first.toISOString().slice(0,10);

  async function search(): Promise<ReportSection> {
    const url = 'https://www.googleapis.com/webmasters/v3/sites/' + encodeURIComponent(properties.search) + '/searchAnalytics/query';
    const query = async (dimensions: string[], rowLimit: number) =>
      (await googleJson<{rows?: SearchRow[]}>(url, token, { startDate: start, endDate: end, dimensions, rowLimit })).rows ?? [];
    const [total, terms, dates] = await Promise.all([query([],1), query(['query'],10), query(['date'],days)]);
    if (!total.length) return { message: 'Search Console has no data for this period.' };
    const r = total[0];
    return { metrics: [{ label: 'Search clicks', value: r.clicks }, { label: 'Impressions', value: r.impressions },
      { label: 'Click-through rate', value: r.ctr * 100, format: 'percent' }, { label: 'Average position', value: r.position, format: 'decimal' }],
      columns: ['Top searches','Clicks','Impressions'], rows: terms.map(x => [x.keys![0], String(x.clicks), String(x.impressions)]),
      trend: dates.map(x => ({ date: x.keys![0], value: x.clicks })) };
  }

  async function analytics(): Promise<ReportSection> {
    const url = 'https://analyticsdata.googleapis.com/v1beta/' + properties.analytics + ':runReport';
    const run = async (metrics: string[], dimensions: string[] = [], limit = 10) =>
      (await googleJson<{rows?: GaRow[]}>(url, token, { dateRanges: [{ startDate: start, endDate: end }], metrics: metrics.map(name => ({name})),
        dimensions: dimensions.map(name => ({name})), limit: String(limit), orderBys: [{ metric: { metricName: metrics[0] }, desc:true }],
        dimensionFilter: { filter: { fieldName: 'hostName', inListFilter: { values: ['www.daroodi.com','daroodi.com'] } } },
      })).rows ?? [];
    const [total, pages] = await Promise.all([run(['activeUsers','sessions','screenPageViews','engagementRate']),run(['screenPageViews'],['pagePath'])]);
    if (!total.length) return { message: 'Google Analytics has no data for this period.' };
    const values = total[0].metricValues.map(x => Number(x.value));
    return { metrics: [{ label: 'Active users', value: values[0] }, { label: 'Sessions', value: values[1] },
      { label: 'Page views', value: values[2] }, { label: 'Engagement rate', value: values[3]*100, format: 'percent' }],
      columns: ['Top pages', 'Views'], rows: pages.map(x => [x.dimensionValues![0].value, x.metricValues[0].value]) };
  }

  async function adsense(): Promise<ReportSection> {
    const url = new URL('https://adsense.googleapis.com/v2/' + properties.adsense + '/reports:generate');
    url.searchParams.set('dateRange','CUSTOM');
    for (const [key,date] of [['startDate',start],['endDate',end]]) {
      const [year,month,day] = date.split('-');
      for (const [part,value] of Object.entries({year,month,day})) url.searchParams.set(key+'.'+part,String(Number(value)));
    }
    url.searchParams.set('currencyCode','GBP');
    url.searchParams.set('filters','DOMAIN_NAME==daroodi.com');
    for (const m of ['ESTIMATED_EARNINGS','IMPRESSIONS','CLICKS','PAGE_VIEWS_RPM']) url.searchParams.append('metrics', m);
    const response = await googleJson<{ totals?: AdsenseRow; rows?: AdsenseRow[] }>(url.href, token);
    const row = response.totals || response.rows?.[0];
    if (!row?.cells?.length) return { message: 'AdSense has no data for this period.' };
    const values = row.cells.map(cell => Number(cell.value));
    return { metrics: [{ label: 'Estimated earnings', value: values[0], format: 'money' }, { label: 'Ad impressions', value: values[1] },
      { label: 'Ad clicks', value: values[2] }, { label: 'Page RPM', value: values[3], format: 'money' }] };
  }

  async function section(id: keyof GoogleProperties, load: () => Promise<ReportSection>): Promise<ReportSection> {
    if (!properties[id]) return { message: 'Choose a property in Tracking settings to see this report.' };
    try { return await load(); } catch (error) {
      return { message: error instanceof GoogleError ? error.message : 'Google could not return data. Try again.' };
    }
  }
  const [searchData, analyticsData, adsenseData] = await Promise.all([section('search',search), section('analytics',analytics), section('adsense',adsense)]);
  return { start, end, search: searchData, analytics: analyticsData, adsense: adsenseData };
}
