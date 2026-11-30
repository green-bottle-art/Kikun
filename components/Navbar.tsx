'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Archive,
  DoorOpen,
  HelpCircle,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { BrandLogo } from './BrandLogo';

export interface NavUser {
  id: string;
  email: string;
  name: string;
  identifier: string;
  role: string;
  unit: string | null;
  department: string;
  initials: string;
}

interface NavbarProps {
  user: NavUser | null;
  pendingCount?: number;
  activeVerifierTab?: 'queue' | 'archive';
}

export function Navbar({
  user,
  pendingCount = 0,
  activeVerifierTab = 'queue',
}: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  const isVerifier =
    user?.role === 'ADMIN_DAAK' ||
    user?.role === 'ADMIN_UPT_LAB' ||
    user?.role === 'ADMIN_REKTORAT';

  const roleDisplay =
    user?.role === 'MAHASISWA'
      ? 'Mahasiswa'
      : user?.role === 'DOSEN'
        ? 'Dosen'
        : user?.unit === 'DAAK'
          ? 'Admin DAAK'
          : user?.unit === 'UPT_LAB'
            ? 'Admin UPT Lab'
            : user?.unit === 'REKTORAT'
              ? 'Admin Rektorat'
              : 'Tamu';

  const navigation = isVerifier
    ? [
        { href: '/', label: 'Beranda', icon: Home },
        { href: '/verifikator', label: 'Dashboard & Antrean', icon: LayoutDashboard, tab: 'queue' as const },
        { href: '/verifikator?tab=archive', label: 'Arsip Keputusan', icon: Archive, tab: 'archive' as const },
        { href: '/bantuan', label: 'Bantuan & QnA', icon: HelpCircle },
      ]
    : [
        { href: '/', label: 'Beranda', icon: Home },
        { href: '/ruangan', label: 'Pilih Ruangan', icon: DoorOpen },
        { href: '/riwayat', label: 'Riwayat Saya', icon: Archive },
        { href: '/bantuan', label: 'Bantuan & QnA', icon: HelpCircle },
      ];

  async function handleLogout() {
    setLogoutError('');
    try {
      const response = await fetch('/api/auth/login', { method: 'DELETE' });
      if (!response.ok) {
        setLogoutError('Gagal mengganti akun. Silakan coba lagi.');
        return;
      }
      setMobileOpen(false);
      router.push('/login');
      router.refresh();
    } catch (error) {
      console.error('Logout error:', error);
      setLogoutError('Koneksi gagal saat mengganti akun.');
    }
  }

  function isActive(href: string, tab?: 'queue' | 'archive') {
    if (href.startsWith('/verifikator')) {
      return pathname.startsWith('/verifikator') && (tab ?? 'queue') === activeVerifierTab;
    }
    return href === '/' ? pathname === '/' : pathname.startsWith(href);
  }

  return (
    <header className="sticky top-0 z-30 w-full border-b border-light-outline-variant bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" aria-label="Kikun Beranda" className="min-w-0 shrink-0">
          <BrandLogo compact />
        </Link>

        <nav aria-label="Navigasi utama" className="hidden h-full flex-1 items-center justify-center gap-5 lg:flex">
          {navigation.map((item) => {
            const active = isActive(item.href, 'tab' in item ? item.tab : undefined);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`relative inline-flex h-full items-center gap-2 whitespace-nowrap text-[13px] font-semibold ${
                  active ? 'text-amikom-purple' : 'text-text-muted hover:text-amikom-purple'
                }`}
              >
                {item.label}
                {'tab' in item && item.tab === 'queue' && pendingCount > 0 && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amikom-purple-tint px-1.5 text-[11px] font-bold tabular-nums text-amikom-purple">
                    {pendingCount}
                  </span>
                )}
                {active && <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-amikom-purple" />}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {user ? (
            <div className="hidden items-center gap-2 lg:flex">
              <div className="inline-flex max-w-[260px] items-center gap-2.5 rounded-full border border-light-outline-variant bg-light-surface px-3 py-1">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amikom-purple text-[11px] font-bold text-white">
                  {isVerifier ? <ShieldCheck className="h-4 w-4" /> : user.initials}
                </div>
                <div className="flex min-w-0 flex-col leading-none">
                  <span className="max-w-[190px] truncate text-[12px] font-semibold text-light-on-surface">
                    {user.name}
                  </span>
                  <span className="max-w-[190px] truncate font-mono text-[11px] text-text-muted">
                    {user.identifier} • {roleDisplay}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 rounded-full border border-light-outline-variant bg-white px-2.5 py-1.5 text-[12px] font-medium text-text-muted hover:border-red-border hover:bg-red-tint hover:text-red-text"
              >
                <LogOut className="h-3.5 w-3.5" />
                Ganti Akun
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="hidden items-center rounded-full bg-amikom-purple px-4 py-1.5 text-[13px] font-semibold text-white hover:bg-amikom-purple-hover lg:inline-flex"
            >
              Masuk SSO
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-light-outline-variant text-text-primary lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {logoutError && (
        <p role="alert" className="px-4 pb-2 text-right text-xs text-red-700 sm:px-6">
          {logoutError}
        </p>
      )}

      {mobileOpen && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="border-t border-light-outline-variant bg-white px-4 py-3 lg:hidden sm:px-6"
        >
          {user ? (
            <div className="mb-3 flex items-center gap-3 rounded-lg border border-light-outline-variant bg-light-surface p-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amikom-purple text-sm font-bold text-white">
                {isVerifier ? <ShieldCheck className="h-5 w-5" /> : user.initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-light-on-surface">{user.name}</p>
                <p className="truncate text-xs text-text-muted">{user.identifier} • {roleDisplay}</p>
                <p className="truncate text-xs text-text-muted">{user.email}</p>
              </div>
            </div>
          ) : (
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="mb-2 flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold text-amikom-purple"
            >
              <UserRound className="h-4 w-4" />
              Masuk SSO
            </Link>
          )}

          <nav aria-label="Navigasi mobile" className="flex flex-col gap-1">
            {navigation.map((item) => {
              const active = isActive(item.href, 'tab' in item ? item.tab : undefined);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                    active
                      ? 'bg-amikom-purple-tint text-amikom-purple'
                      : 'text-light-on-surface hover:bg-light-surface'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="flex-1">{item.label}</span>
                  {'tab' in item && item.tab === 'queue' && pendingCount > 0 && (
                    <span className="rounded-full bg-amikom-purple px-2 py-0.5 text-xs font-semibold text-white">
                      {pendingCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {user && (
            <button
              type="button"
              onClick={handleLogout}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-light-outline-variant px-3 py-2.5 text-sm font-semibold text-text-muted hover:border-red-border hover:bg-red-tint hover:text-red-text"
            >
              <LogOut className="h-4 w-4" />
              Ganti Akun
            </button>
          )}
        </motion.div>
      )}
    </header>
  );
}

export default Navbar;
