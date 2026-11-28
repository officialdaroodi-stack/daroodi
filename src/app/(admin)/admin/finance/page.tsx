import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getCurrentUser } from '@/lib/auth-server';
import { canManageFinance } from '@/lib/rbac';
import { SalesReport } from '@/components/admin/SalesReport';

export default async function FinanceOverviewPage() {
  if (!canManageFinance((await getCurrentUser())?.role)) redirect('/admin');
  const db = await createClient();
  const start = new Date().toISOString().slice(0, 4) + '-01-01';
  const end = String(Number(start.slice(0,4)) + 1) + '-01-01';
  const [report, payments] = await Promise.all([
    db.rpc('store_sales_report', { start_date: start, end_date: end }),
    db.from('payouts').select('id,amount,currency,status,transaction_reference,payout_method,created_at').order('created_at', { ascending: false }).limit(50),
  ]);
  return <div className="cms-workspace"><h1>Sales and profit</h1>
    <p>Sales include paid orders this calendar year, excluding cancelled and refunded orders.</p>
    <Link href="/admin/finance/payouts">Commission payments →</Link>
    {report.error || !report.data || payments.error ? <p role="alert">Could not load the finance report. Refresh to try again.</p>
      : <SalesReport report={report.data} payments={payments.data} year={start.slice(0,4)} />}
  </div>;
}
