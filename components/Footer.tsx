import React from 'react';
import Link from 'next/link';
import { HelpCircle } from 'lucide-react';

export function Footer() {
  return (
    <footer className="w-full border-t border-light-outline-variant bg-light-surface mt-auto">
      <div className="max-w-[1200px] mx-auto px-page-margin py-6 flex flex-col sm:flex-row items-center justify-between gap-3">
        <p className="font-label text-[12px] text-text-muted text-center sm:text-left">
          Kikun • Universitas AMIKOM Yogyakarta — Sistem Peminjaman Fasilitas Kampus Terpadu
        </p>
        <Link
          href="/bantuan"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-light-outline-variant bg-white hover:border-amikom-purple hover:bg-amikom-purple-tint text-amikom-purple font-label text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <HelpCircle className="w-4 h-4" />
          <span>Bantuan &amp; FAQ</span>
        </Link>
      </div>
    </footer>
  );
}

export default Footer;
