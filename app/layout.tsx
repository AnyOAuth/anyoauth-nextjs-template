import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'AnyOAuth Next.js Template',
  description:
    'A Next.js App Router starter with AnyOAuth sign-in, users, projects, API keys and a dashboard backed by Cloudflare D1.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
