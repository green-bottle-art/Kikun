import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import BookingFormClient from '@/components/BookingFormClient';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

interface BookingPageProps {
  params: Promise<{ roomId: string }>;
  searchParams: Promise<{ date?: string; start?: string; end?: string }>;
}

export default async function BookingPage({ params, searchParams }: BookingPageProps) {
  const [{ roomId }, query] = await Promise.all([params, searchParams]);
  const user = await getCurrentUser();

  if (!user) {
    redirect('/login');
  }

  if (user.role === 'ADMIN_DAAK' || user.role === 'ADMIN_UPT_LAB' || user.role === 'ADMIN_REKTORAT') {
    redirect('/verifikator');
  }

  const room = await prisma.room.findUnique({
    where: { id: roomId },
  });

  if (!room) {
    return (
      <>
        <Navbar user={user} />
        <main className="max-w-2xl mx-auto px-4 py-24 text-center">
          <h1 className="text-2xl font-headline font-bold text-slate-900 mb-3">Ruangan Tidak Ditemukan</h1>
          <p className="text-slate-500 mb-6">ID ruangan tidak valid atau ruangan sudah dihapus.</p>
          <Link href="/ruangan" className="inline-flex items-center gap-2 text-violet-700 hover:underline">
            <ArrowLeft className="w-4 h-4" /> Kembali ke Katalog
          </Link>
        </main>
        <Footer />
      </>
    );
  }

  const isRestrictedRoom = room.isDosenOnly || room.category === 'LAB_STUDIO';
  if (isRestrictedRoom && user.role === 'MAHASISWA') {
    return (
      <>
        <Navbar user={user} />
        <main className="max-w-2xl mx-auto px-4 py-24 text-center">
          <div className="w-16 h-16 rounded-full bg-amber-50 flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">🔒</span>
          </div>
          <h1 className="text-2xl font-headline font-bold text-slate-900 mb-3">Akses Dibatasi</h1>
          <p className="text-slate-500 mb-6">
            <strong>{room.name}</strong>{' '}
            {room.category === 'LAB_STUDIO'
              ? 'khusus untuk pemesanan oleh Dosen.'
              : 'hanya dapat dipesan oleh Dosen & Karyawan AMIKOM Yogyakarta.'}
          </p>
          <Link href="/ruangan" className="inline-flex items-center gap-2 text-violet-700 hover:underline">
            <ArrowLeft className="w-4 h-4" /> Kembali ke Katalog
          </Link>
        </main>
        <Footer />
      </>
    );
  }

  const academicPrograms =
    user.role === 'DOSEN' &&
    (room.category === 'KELAS' || room.category === 'LAB_STUDIO') &&
    user.facultyId
      ? await prisma.studyProgram.findMany({
          where: { facultyId: user.facultyId },
          orderBy: { name: 'asc' },
          include: {
            courses: {
              where: { offerings: { some: { lecturerId: user.id } } },
              orderBy: { name: 'asc' },
              include: {
                offerings: {
                  where: { lecturerId: user.id },
                  include: { classes: { orderBy: { name: 'asc' } } },
                },
              },
            },
          },
        })
      : [];
  const academicOptions = academicPrograms.map((program) => ({
    id: program.id,
    name: program.name,
    courses: program.courses.map((course) => ({
      id: course.id,
      code: course.code,
      name: course.name,
      classes: course.offerings.flatMap((offering) =>
        offering.classes.map((courseClass) => ({
          id: courseClass.id,
          name: courseClass.name,
        }))
      ),
    })),
  }));

  return (
    <>
      <Navbar user={user} />
      <main className="bg-[#F8FAFC] min-h-screen">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-6">
            <Link href="/" className="hover:text-violet-700">Beranda</Link>
            <span>/</span>
            <Link href="/ruangan" className="hover:text-violet-700">Katalog Ruangan</Link>
            <span>/</span>
            <span className="text-slate-800 font-medium">Form Pemesanan</span>
          </div>

          {/* Header */}
          <div className="mb-8">
            <Link href="/ruangan" className="inline-flex items-center gap-2 text-sm text-violet-700 hover:text-violet-800 mb-3 group">
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
              Kembali ke Katalog
            </Link>
            <h1 className="text-2xl sm:text-3xl font-headline font-bold text-slate-900">
              Formulir Pemesanan Ruangan
            </h1>
            <p className="text-slate-500 mt-1">
              Isi formulir di bawah ini untuk mengajukan pemesanan <strong>{room.name}</strong>.
            </p>
          </div>

          <BookingFormClient
            room={room}
            user={user}
            academicPrograms={academicOptions}
            initialDate={query.date}
            initialStartTime={query.start}
            initialEndTime={query.end}
          />
        </div>
      </main>
      <Footer />
    </>
  );
}
