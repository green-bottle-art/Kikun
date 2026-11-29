import { getCurrentUser } from '@/lib/auth';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import BantuanClient from '@/components/BantuanClient';

export default async function BantuanPage() {
  const user = await getCurrentUser();

  return (
    <>
      <Navbar user={user} />
      <main className="bg-[#F8FAFC] min-h-screen">
        {/* Hero */}
        <div className="bg-gradient-to-br from-[#4C1D95] to-[#6D28D9] text-white py-16">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
            <h1 className="text-3xl sm:text-4xl font-headline font-bold mb-3">Pusat Bantuan & FAQ</h1>
            <p className="text-violet-200 mb-8">Temukan jawaban atas pertanyaan umum seputar penggunaan Kikun AMIKOM.</p>
          </div>
        </div>

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* FAQ */}
            <div className="lg:col-span-2">
              <BantuanClient />
            </div>

            {/* Sidebar: Authority Cards */}
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Unit Verifikator</h2>
              {[
                { name: 'DAAK', full: 'Direktorat Administrasi Akademik & Kemahasiswaan', rooms: '52 Ruang Kelas', color: 'border-violet-200 bg-violet-50', accent: 'text-violet-700' },
                { name: 'UPT Lab', full: 'Unit Pelaksana Teknis Laboratorium', rooms: '29 Lab & Studio', color: 'border-blue-200 bg-blue-50', accent: 'text-blue-700' },
                { name: 'Rektorat', full: 'Sekretariat & Fasilitas Umum', rooms: '10 Fasilitas Umum', color: 'border-emerald-200 bg-emerald-50', accent: 'text-emerald-700' },
              ].map((u) => (
                <div key={u.name} className={`rounded-xl border p-4 ${u.color}`}>
                  <div className={`text-sm font-bold mb-1 ${u.accent}`}>{u.name}</div>
                  <p className="text-xs text-slate-600 mb-2">{u.full}</p>
                  <span className="text-xs font-medium text-slate-500 bg-white rounded-full px-2.5 py-0.5 border border-slate-200">{u.rooms}</span>
                </div>
              ))}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 mt-4">
                <h3 className="text-sm font-semibold text-slate-700 mb-2">Hubungi Kami</h3>
                <p className="text-xs text-slate-500 mb-1">📧 helpdesk@amikom.ac.id</p>
                <p className="text-xs text-slate-500 mb-1">📞 (0274) 884201</p>
                <p className="text-xs text-slate-500">🕐 Senin–Jumat, 08:00–16:00 WIB</p>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
