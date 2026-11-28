'use client';

type Month = { month: string; currency: string; orders: number; sales: number };
type Payment = { id: string; amount: number; currency: string; status: string; transaction_reference: string | null; payout_method: string; created_at: string };
type Report = { months: Month[]; approved: number; pending: number; payouts: {currency: string; amount: number}[] };
const money = (amount: number, currency = 'GBP') => new Intl.NumberFormat('en-GB', {style:'currency', currency}).format(amount);

export function SalesReport({ report, payments, year }: { report: Report; payments: Payment[]; year: string }) {
  const totals = new Map<string, { amount: number; orders: number }>();
  for (const row of report.months) {
    const total = totals.get(row.currency) ?? { amount: 0, orders: 0 };
    totals.set(row.currency, { amount: total.amount + row.sales, orders: total.orders + row.orders });
  }
  if (!totals.size) totals.set('GBP', { amount: 0, orders: 0 });
  function download() {
    const rows = [['Month','Currency','Paid orders','Sales','Average order value'], ...report.months.map(m =>
      [m.month, m.currency, m.orders, m.sales.toFixed(2), (m.sales/m.orders).toFixed(2)])];
    const blob = new Blob([rows.map(row => row.join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `daroodi-sales-${year}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <>
    <div className="metrics-grid">
      <div className="stat-card"><div><div className="stat-label">Sales in {year}</div>{[...totals].map(([c,t]) => <strong key={c}>{money(t.amount,c)} </strong>)}</div></div>
      <div className="stat-card"><div><div className="stat-label">Net profit</div><strong>Unavailable</strong><p>Product and operating costs are not recorded.</p></div></div>
      <div className="stat-card"><div><div className="stat-label">Approved commissions awaiting payment</div><strong>{money(report.approved)}</strong></div></div>
      <div className="stat-card"><div><div className="stat-label">Completed payouts</div>{report.payouts.length ? report.payouts.map(p => <strong key={p.currency}>{money(p.amount,p.currency)} </strong>) : <strong>{money(0)}</strong>}</div></div>
    </div>
    <section className="cms-report cms-panel"><h2>Monthly sales</h2>
      {report.months.length ? <table><thead><tr><th>Month</th><th>Paid orders</th><th>Sales</th><th>Average order value</th></tr></thead>
        <tbody>{report.months.map(m => <tr key={m.month+m.currency}><td>{m.month}</td><td>{m.orders}</td><td>{money(m.sales,m.currency)}</td><td>{money(m.sales/m.orders,m.currency)}</td></tr>)}</tbody></table>
        : <p>No paid orders recorded this year.</p>}
      <button className="btn-3d-secondary" onClick={download}>Download sales report (CSV)</button>
    </section>
    <section className="cms-report cms-panel"><h2>Recent salary and commission payments</h2>
      {payments.length ? <table><thead><tr><th>Date</th><th>Amount</th><th>Method</th><th>Reference</th><th>Status</th></tr></thead><tbody>
        {payments.map(p => <tr key={p.id}><td>{p.created_at.slice(0,10)}</td><td>{money(p.amount,p.currency)}</td><td>{p.payout_method}</td><td>{p.transaction_reference || '—'}</td><td>{p.status}</td></tr>)}
      </tbody></table> : <p>No payments recorded.</p>}
    </section>
  </>;
}
