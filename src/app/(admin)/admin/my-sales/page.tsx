import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getCurrentUser } from '@/lib/auth-server';

export default async function MySalesPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/auth/login?next=/admin/my-sales');
  const db = await createClient();
  const [profile, approved, paid, referrals, payouts] = await Promise.all([
    db.from('profiles').select('assigned_country,assigned_region,commission_rate').eq('id',user.id).single(),
    db.rpc('store_partner_commission_total', { commission_status: 'approved' }),
    db.rpc('store_partner_commission_total', { commission_status: 'disbursed' }),
    db.from('orders').select('id',{count:'exact',head:true}).eq('agent_id',user.id),
    db.from('payouts').select('amount,currency,status,created_at').eq('recipient_id',user.id).order('created_at',{ascending:false}).limit(20),
  ]);
  if (profile.error || approved.error || paid.error || referrals.error || payouts.error) return <p role="alert">Could not load your sales profile. Refresh to try again.</p>;
  const p = profile.data;
  return <div className="cms-workspace"><h1>My commissions</h1><h2>{user.full_name || user.email}</h2>
    <p>Sales region · {[p.assigned_region,p.assigned_country].filter(Boolean).join(', ') || 'Unassigned'}</p>
    <p>Commission rate · {p.commission_rate == null ? 'Unassigned' : `${Number((p.commission_rate*100).toFixed(2))}%`}</p>
    <div className="metrics-grid">
      {[[ 'Approved commissions', `£${Number(approved.data).toFixed(2)}` ], ['Total earned', `£${(Number(approved.data)+Number(paid.data)).toFixed(2)}`], ['Orders from referrals', referrals.count ?? 0]].map(([label,value]) =>
        <div className="stat-card" key={label}><div><div className="stat-label">{label}</div><strong>{value}</strong></div></div>)}
    </div>
    <section className="cms-panel"><h2>Your referral link</h2>
      <p>Share this link to attach your account to orders placed during that visit.</p>
      <a href={`https://daroodi.vercel.app/?ref=${user.id}`}>https://daroodi.vercel.app/?ref={user.id}</a>
    </section>
    <section className="cms-panel"><h2>Your payments</h2>{payouts.data.length ? <ul>{payouts.data.map((item,i) => <li key={i}>{item.created_at.slice(0,10)} · {item.amount} {item.currency} · {item.status}</li>)}</ul>
      : <p>No payments recorded for your account.</p>}</section>
  </div>;
}
