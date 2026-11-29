import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import VerifikatorClient from '@/components/VerifikatorClient';

const AUTHORITY_MAP: Record<string, string> = {
  ADMIN_DAAK: 'DAAK',
  ADMIN_UPT_LAB: 'UPT_LAB',
  ADMIN_REKTORAT: 'REKTORAT',
};

const AUTHORITY_LABEL: Record<string, string> = {
  DAAK: 'DAAK',
  UPT_LAB: 'UPT Lab',
  REKTORAT: 'Rektorat',
};

interface VerifikatorPageProps {
  searchParams: Promise<{ tab?: string }>;
}

export default async function VerifikatorPage({ searchParams }: VerifikatorPageProps) {
  const [{ tab }, user] = await Promise.all([searchParams, getCurrentUser()]);
  if (!user) redirect('/login');

  const authority = AUTHORITY_MAP[user.role];
  if (!authority || user.unit !== authority) redirect('/');
  const activeTab = tab === 'archive' ? 'archive' : 'queue';

  return (
    <>
      <Navbar user={user} activeVerifierTab={activeTab} />
      <main className="bg-[#F8FAFC] min-h-screen">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-1">
              <div className="w-9 h-9 rounded-lg bg-violet-700 flex items-center justify-center">
                <span className="text-white text-xs font-bold">{AUTHORITY_LABEL[authority]?.slice(0, 2)}</span>
              </div>
              <div>
                <h1 className="text-2xl font-headline font-bold text-slate-900">Portal Verifikator</h1>
                <p className="text-sm text-slate-500">Unit: <strong className="text-violet-700">{AUTHORITY_LABEL[authority]}</strong></p>
              </div>
            </div>
          </div>
          <VerifikatorClient currentAuthority={authority} initialTab={activeTab} />
        </div>
      </main>
      <Footer />
    </>
  );
}
