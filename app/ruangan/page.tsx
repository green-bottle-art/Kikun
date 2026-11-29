import React, { Suspense } from 'react';
import { getCurrentUser } from '@/lib/auth';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { RoomCatalogClient } from '@/components/RoomCatalogClient';

export const dynamic = 'force-dynamic';

export default async function RuanganPage() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen w-full bg-light-surface flex flex-col">
      <Navbar user={user} />
      <Suspense fallback={<div className="p-12 text-center text-text-muted">Memuat katalog ruangan...</div>}>
        <RoomCatalogClient user={user} />
      </Suspense>
      <Footer />
    </div>
  );
}
