export type GoogleProperties = { search: string; analytics: string; adsense: string };
export type Choices = Record<keyof GoogleProperties, { id: string; name: string }[]>;
export type ConnectionStatus = { configured: boolean; connected: boolean; manager: boolean; properties: GoogleProperties };
export type Metric = { label: string; value: number; format?: 'money' | 'percent' | 'decimal' };
export type ReportSection = { metrics?: Metric[]; columns?: string[]; rows?: string[][]; trend?: { date: string; value: number }[]; message?: string };
export type GoogleReport = { start: string; end: string; search: ReportSection; analytics: ReportSection; adsense: ReportSection };
export const emptyProperties: GoogleProperties = { search: '', analytics: '', adsense: '' };
export const names = { search: 'Search Console', analytics: 'Google Analytics', adsense: 'AdSense' };
