import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/Providers';
import { AppLayout } from '@/components/AppLayout';

export const metadata: Metadata = {
  title: 'FuncForge — Multi-Cloud Serverless Management',
  description:
    'Deploy, monitor, and manage serverless functions across AWS Lambda, Azure Functions, and Google Cloud Functions.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <AppLayout>{children}</AppLayout>
        </Providers>
      </body>
    </html>
  );
}