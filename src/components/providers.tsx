'use client';

import type { ReactNode } from 'react';
import { AntdRegistry } from '@ant-design/nextjs-registry';
import { App, ConfigProvider } from 'antd';

// AntdRegistry collects antd's CSS-in-JS styles during server rendering,
// so pages don't flash unstyled on first load.
// App provides context for message / notification / modal (use App.useApp()).
export default function Providers({ children }: { children: ReactNode }) {
  return (
    // `layer` puts antd's CSS in @layer antd so Tailwind utilities can override it
    // (layer order is declared at the top of globals.css)
    <AntdRegistry layer>
      <ConfigProvider
        theme={{
          token: {
            fontFamily: 'var(--font-geist-sans), Arial, Helvetica, sans-serif',
            colorPrimary: '#ea580c', // GazUP orange
            borderRadius: 10,
          },
          components: {
            Card: { headerFontSize: 17 },
          },
        }}
      >
        <App>{children}</App>
      </ConfigProvider>
    </AntdRegistry>
  );
}
