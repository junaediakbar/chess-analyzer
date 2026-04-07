import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Chess Analyzer',
  description: 'Analisis catur bertenaga Stockfish 16 — gratis, cepat, akurat',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className="dark">
      <body className={`${inter.className} bg-[#1a1a1a]`}>{children}</body>
    </html>
  );
}
