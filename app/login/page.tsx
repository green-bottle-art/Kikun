'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Eye, EyeOff, ArrowRight, HelpCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { BrandLogo } from '@/components/BrandLogo';

const PEMOHON_ACCOUNTS = [
  { label: 'Mahasiswa', cred: '22.11.4821@students.amikom.ac.id', desc: 'Fitra Anom • 22.11.4821' },
  { label: 'Dosen', cred: 'budi.santoso@amikom.ac.id', desc: 'Budi Santoso, M.Kom • NIK 190302415' },
];

const VERIFIKATOR_ACCOUNTS = [
  { label: 'Admin DAAK', cred: 'admin.daak@amikom.ac.id', desc: '52 Ruang Kelas' },
  { label: 'Admin UPT Lab', cred: 'admin.uptlab@amikom.ac.id', desc: '29 Lab & Studio' },
  { label: 'Admin Rektorat', cred: 'admin.rektorat@amikom.ac.id', desc: 'Cinema, Aula & Meeting' },
];

export default function LoginPage() {
  const router = useRouter();
  const [group, setGroup] = useState<'pemohon' | 'verifikator'>('pemohon');
  const [credential, setCredential] = useState('22.11.4821@students.amikom.ac.id');
  const [password, setPassword] = useState('simulasi-amikom-2026');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function selectAccount(cred: string) {
    setCredential(cred);
    setPassword('simulasi-amikom-2026');
    setError('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential }),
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
                Pilih peran simulasi di bawah untuk mengisi kredensial secara otomatis.
              </p>
            </header>

            {/* Compact Role Switcher Tabs + 5 Credentials */}
            <section
              aria-label="Pilih peran simulasi"
              className="rounded border border-light-outline-variant bg-light-surface p-3 flex flex-col gap-2.5"
            >
              <div
                className="grid grid-cols-2 gap-1 p-0.5 rounded-sm bg-light-surface-container border border-light-outline-variant"
                role="tablist"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={group === 'pemohon'}
                  onClick={() => {
                    setGroup('pemohon');
                    selectAccount(PEMOHON_ACCOUNTS[0].cred);
                  }}
                  className={`py-1.5 rounded-sm font-label text-[12px] font-semibold transition-all ${
                    group === 'pemohon'
                      ? 'bg-white text-amikom-purple shadow-sm'
                      : 'text-text-muted hover:text-amikom-purple'
                  }`}
                >
                  Pemohon
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={group === 'verifikator'}
                  onClick={() => {
                    setGroup('verifikator');
                    selectAccount(VERIFIKATOR_ACCOUNTS[0].cred);
                  }}
                  className={`py-1.5 rounded-sm font-label text-[12px] font-semibold transition-all ${
                    group === 'verifikator'
                      ? 'bg-white text-amikom-purple shadow-sm'
                      : 'text-text-muted hover:text-amikom-purple'
                  }`}
                >
                  Verifikator Unit
                </button>
              </div>

              {group === 'pemohon' ? (
                <div className="grid grid-cols-2 gap-2">
                  {PEMOHON_ACCOUNTS.map((acc) => {
                    const active = credential === acc.cred;
                    return (
                      <button
                        key={acc.cred}
                        type="button"
                        onClick={() => selectAccount(acc.cred)}
                        className={`py-2 px-2.5 rounded-sm border text-left transition-colors ${
                          active
                            ? 'border-amikom-purple bg-amikom-purple-tint text-amikom-purple'
                            : 'border-light-outline-variant bg-white text-light-on-surface hover:border-amikom-purple hover:text-amikom-purple'
                        }`}
                      >
                        <span className="block font-label text-[12px] font-semibold">
                          {acc.label}
                        </span>
                        <span className="block font-mono text-[10px] text-text-muted truncate">
                          {acc.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-1.5">
                  {VERIFIKATOR_ACCOUNTS.map((acc) => {
                    const active = credential === acc.cred;
                    return (
                      <button
                        key={acc.cred}
                        type="button"
                        onClick={() => selectAccount(acc.cred)}
                        className={`py-2 px-1.5 rounded-sm border text-center transition-colors ${
                          active
                            ? 'border-amikom-purple bg-amikom-purple-tint text-amikom-purple'
                            : 'border-light-outline-variant bg-white text-light-on-surface hover:border-amikom-purple hover:text-amikom-purple'
                        }`}
                      >
                        <span className="block font-label text-[11px] font-semibold">
                          {acc.label}
                        </span>
                        <span className="block font-body text-[10px] text-text-muted truncate">
                          {acc.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Form */}
            <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
              <label className="flex flex-col gap-1.5 w-full">
                <span className="font-label text-[13px] font-medium text-light-on-surface">
                  Identitas Kampus (NIM / NIK / Email)
                </span>
                <input
                  type="text"
                  value={credential}
                  onChange={(e) => setCredential(e.target.value)}
                  placeholder="22.11.xxxx atau nik@amikom.ac.id"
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
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi akun kampus"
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
                <span>{loading ? 'Memproses...' : 'Lanjutkan ke Dashboard'}</span>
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
          <Link
            href="/bantuan"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-light-outline-variant bg-white hover:border-amikom-purple hover:bg-amikom-purple-tint text-amikom-purple font-label text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <HelpCircle className="w-4 h-4" />
            <span>Bantuan &amp; FAQ</span>
          </Link>
        </div>
      </footer>
    </div>
  );
}
