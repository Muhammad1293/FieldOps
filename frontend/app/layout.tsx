import type { Metadata } from 'next';
import './globals.css';
import { Toaster } from 'react-hot-toast';

export const metadata: Metadata = {
  title: 'FieldOps — Field Service Management',
  description: 'Manage field service jobs, technicians and clients',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=DM+Mono&display=swap" rel="stylesheet" />
      </head>
      <body>
        {children}
        <Toaster position="top-right" toastOptions={{
          style: { background: '#1a1a24', color: '#e8e8f0', border: '1px solid #2a2a3a' },
        }} />
      </body>
    </html>
  );
}
