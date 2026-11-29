import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import RiwayatClient from '@/components/RiwayatClient';

export default async function RiwayatPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.role === 'ADMIN_DAAK' || user.role === 'ADMIN_UPT_LAB' || user.role === 'ADMIN_REKTORAT') {
    redirect('/verifikator');
  }

  return (
    <>
      <Navbar user={user} />
      <main className="bg-[#F8FAFC] min-h-screen">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="mb-8">
            <h1 className="text-2xl sm:text-3xl font-headline font-bold text-slate-900">
              Riwayat Pengajuan
            </h1>
            <p className="text-slate-500 mt-1 text-sm">
              Pantau status seluruh pengajuan pemesanan ruangan Anda.
            </p>
          </div>
          <RiwayatClient />
        </div>
      </main>
      <Footer />
    </>
  );
}
