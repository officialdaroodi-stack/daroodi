import { createClient } from '@/lib/supabase/client';
import { TrackingSettings } from '@/lib/types';

export const DEFAULT_TRACKING_SETTINGS: TrackingSettings = {
  ga4_measurement_id: '', gtm_container_id: '', meta_pixel_id: '', tiktok_pixel_id: '',
  custom_head_scripts: '', custom_body_scripts: '',
};
export async function getTrackingSettings(): Promise<TrackingSettings> {
  const { data,error } = await createClient().from('site_settings').select('value').eq('key', 'tracking').maybeSingle();
  if (error) throw error;
  return { ...DEFAULT_TRACKING_SETTINGS, ...data?.value };
}
export async function saveTrackingSettings(settings: TrackingSettings): Promise<TrackingSettings> {
  const value = { ...settings, updated_at:new Date().toISOString() };
  const {error} = await createClient().from('site_settings').upsert({key:'tracking',value,updated_at:value.updated_at}).select('key').single();
  if (error) throw error;
  window.dispatchEvent(new CustomEvent('daroodi:settings-updated'));
  return value;
}
