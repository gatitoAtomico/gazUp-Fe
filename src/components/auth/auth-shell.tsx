'use client';

import type { ReactNode } from 'react';
import { Card, Typography } from 'antd';
import { BellOutlined, DashboardOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import Logo from '@/components/brand/logo';
import CylinderGauge from '@/components/dashboard/cylinder-gauge';

const FEATURES = [
  { icon: <DashboardOutlined />, text: 'Live gas levels for every cylinder' },
  { icon: <BellOutlined />, text: 'Know before you run out' },
  { icon: <SafetyCertificateOutlined />, text: 'All your sites in one place' },
];

// Split-screen layout shared by the login and register pages:
// brand panel on the left (hidden on small screens), form card on the right.
export default function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen w-full lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-linear-to-br from-slate-900 via-slate-800 to-orange-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-orange-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-orange-400/10 blur-3xl" />

        <Logo light />

        <div className="relative">
          <div className="mb-10 flex items-end gap-6">
            <CylinderGauge level={82} status="ok" size="lg" />
            <CylinderGauge level={36} status="warning" size="md" />
            <CylinderGauge level={12} status="critical" size="sm" />
          </div>
          <h2 className="mb-6 max-w-md text-3xl leading-tight font-semibold">Never run out of gas again.</h2>
          <ul className="space-y-3">
            {FEATURES.map((f) => (
              <li key={f.text} className="flex items-center gap-3 text-slate-200">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-orange-300">{f.icon}</span>
                {f.text}
              </li>
            ))}
          </ul>
        </div>

        <p className="text-sm text-slate-400">© 2026 GazUP</p>
      </aside>

      <main className="flex items-center justify-center bg-slate-50 p-4 sm:p-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex justify-center lg:hidden">
            <Logo />
          </div>
          <Card variant="borderless" className="shadow-xl shadow-slate-200/60" styles={{ body: { padding: 32 } }}>
            <Typography.Title level={3} style={{ marginBottom: 4 }}>
              {title}
            </Typography.Title>
            <Typography.Paragraph type="secondary" style={{ marginBottom: 28 }}>
              {subtitle}
            </Typography.Paragraph>
            {children}
          </Card>
        </div>
      </main>
    </div>
  );
}
