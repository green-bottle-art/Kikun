import type { Metadata } from 'next';
import { Mulish, Instrument_Sans, Source_Code_Pro } from 'next/font/google';
import './globals.css';

const mulish = Mulish({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-mulish',
});

const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-instrument-sans',
});

const sourceCodePro = Source_Code_Pro({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-source-code-pro',
});

export const metadata: Metadata = {
  title: 'Kikun — Universitas AMIKOM Yogyakarta | Peminjaman Ruangan One-Click',
  description:
    'Sistem Peminjaman Ruangan & Fasilitas Kampus Terpadu Universitas AMIKOM Yogyakarta (DAAK, UPT Lab, Rektorat).',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${mulish.variable} ${instrumentSans.variable} ${sourceCodePro.variable}`}
    >
      <body className="min-h-screen bg-light-surface text-light-on-surface font-body antialiased flex flex-col">
        {children}
      </body>
    </html>
  );
}
