'use client';

import React from 'react';
import Link from 'next/link';
import { Globe, Users, Share2, Award, ArrowRight, Video, Copy } from 'lucide-react';

export default function MarketingOverviewPage() {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '2.2rem', color: 'var(--green-900)' }}>Campaigns</h1>
          <p style={{ color: 'var(--slate-500)', fontSize: '0.9rem' }}>
            Find campaign materials to share with your sales team.
          </p>
        </div>

        <Link href="/admin/marketing/country-managers" className="btn-3d-primary" style={{ padding: '10px 20px', fontSize: '0.88rem' }}>
          <Users size={18} /> View sales team →
        </Link>
      </div>

      {/* Campaign Asset Center */}
      <div className="data-card">
        <div className="data-card-header">
          <h2 className="data-card-title">Campaign materials</h2>
        </div>

        <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <p>No campaign materials have been added.</p>
        </div>
      </div>
    </div>
  );
}
