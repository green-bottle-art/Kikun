'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { BrandLogo } from '@/components/BrandLogo';

export default function LoginPage() {
  const router = useRouter();
  const [credential, setCredential] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Gagal masuk.');
        setLoading(false);
        return;
      }
      router.push('/');
      router.refresh();
    } catch {
      setError('Terjadi kesalahan jaringan.');
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen w-full bg-light-surface flex flex-col">
      <main className="flex-1 w-full flex items-center justify-center px-page-margin py-section">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="w-full max-w-[460px] flex flex-col gap-5"
        >
          {/* Brand Header */}
          <div className="flex justify-center">
            <BrandLogo />
          </div>

          {/* Focused Login Card */}
          <article className="w-full rounded-md border border-light-outline-variant bg-white p-card-pad shadow-sm flex flex-col gap-6">
            <header className="flex flex-col gap-1">
              <h1 className="font-headline text-[20px] font-bold text-light-on-surface tracking-tight">
                Masuk ke Portal Ruangan
              </h1>
              <p className="font-body text-[13px] text-text-muted">
                Masuk menggunakan email atau nomor identitas kampus dan kata sandi Anda.
              </p>
            </header>

            {/* Form */}
            <form className="flex flex-col gap-4" onSubmit={handleSubmit} autoComplete="off">
              <label className="flex flex-col gap-1.5 w-full">
                <span className="font-label text-[13px] font-medium text-light-on-surface">
                  Identitas Kampus (Email / NIM / NIDN / NII)
                </span>
                <input
                  type="text"
                  name="username"
                  value={credential}
                  onChange={(e) => setCredential(e.target.value)}
                  placeholder="Email atau nomor identitas kampus"
                  autoComplete="off"
                  required
                  className="w-full rounded border border-light-outline-variant bg-white px-3 py-2.5 font-mono text-[12px] text-light-on-surface placeholder:text-text-muted focus:border-amikom-purple focus:outline-none focus:ring-2 focus:ring-amikom-purple/15"
                />
              </label>

              <label className="flex flex-col gap-1.5 w-full">
                <span className="font-label text-[13px] font-medium text-light-on-surface">
                  Kata Sandi
                </span>
                <div className="relative flex items-center">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi akun kampus"
                    autoComplete="off"
                    required
                    className="w-full rounded border border-light-outline-variant bg-white pl-3 pr-10 py-2.5 font-body text-[14px] text-light-on-surface placeholder:text-text-muted focus:border-amikom-purple focus:outline-none focus:ring-2 focus:ring-amikom-purple/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Tampilkan kata sandi"
                    className="absolute right-2 inline-flex items-center justify-center p-1.5 rounded-sm text-text-muted hover:text-light-on-surface hover:bg-light-surface-container"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>

              {error && (
                <div className="rounded border border-red-border bg-red-tint px-3 py-2 text-[12px] text-red-text font-medium">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-amikom-purple text-white font-label text-[14px] font-semibold hover:bg-amikom-purple-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amikom-purple focus-visible:ring-offset-2 transition-colors disabled:opacity-60"
              >
                <span>{loading ? 'Memproses...' : 'Masuk'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </article>
        </motion.div>
      </main>

      <footer className="w-full border-t border-light-outline-variant bg-light-surface mt-auto">
        <div className="max-w-[1200px] mx-auto px-page-margin py-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="font-label text-[12px] text-text-muted">
            Kikun • Universitas AMIKOM Yogyakarta — Sistem Peminjaman Fasilitas Kampus Terpadu
          </p>
        </div>
      </footer>
    </div>
  );
}
