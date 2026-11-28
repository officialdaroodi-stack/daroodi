import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth-server';
import { createClient } from '@/lib/supabase/server';
import { getRoleDisplayName } from '@/lib/rbac';
import { AccountActions } from '@/components/account/AccountActions';

export default async function StaffProfile() {
  const user = await getCurrentUser();
  if (!user) redirect('/auth/login?next=/admin/profile');
  const db = await createClient();
  const { data, error } = await db.from('profiles').select('full_name,email,phone,assigned_country,assigned_region,commission_rate,created_at')
    .eq('id', user.id).single();
  if (error) return <p role="alert">Could not load your profile. Refresh to try again.</p>;
  const entries = [
    ['Name', data.full_name || 'Not set'], ['Email', data.email], ['Role', getRoleDisplayName(user.role)],
    ['Phone', data.phone || 'Not set'], ['Country',data.assigned_country || 'Unassigned'], ['Region',data.assigned_region || 'Unassigned'],
    ['Member since', new Date(data.created_at).toLocaleDateString('en-GB',{dateStyle:'long',timeZone:'UTC'})],
  ];
  if (user.role === 'regional_sales_agent' || user.role === 'country_sales_manager')
    entries.push(['Commission rate',data.commission_rate == null ? 'Unassigned' : Number((data.commission_rate*100).toFixed(2)) + '%']);
  return <div className="cms-workspace"><h1>My account</h1><div className="cms-panel">
    <dl className="staff-profile">{entries.map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <AccountActions />
  </div></div>;
}
