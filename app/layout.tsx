import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Mandato — Property Tours',
  description: 'Immersive 3D property tours for real estate agents.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-ink text-white antialiased">{children}</body>
    </html>
  );
}
