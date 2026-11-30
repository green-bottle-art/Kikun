import React from 'react';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, isVerifierRole } from '@/lib/auth';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { HomeDashboardClient } from '@/components/HomeDashboardClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  const isVerifier = isVerifierRole(user.role);

  const isMahasiswa = user.role === 'MAHASISWA';
  const [kelasCount, labCount, umumCount] = await Promise.all([
    prisma.room.count({ where: { category: 'KELAS' } }),
    isMahasiswa ? 0 : prisma.room.count({ where: { category: 'LAB_STUDIO' } }),
    prisma.room.count({
      where: {
        category: { in: ['FASILITAS_UMUM', 'MEETING'] },
        ...(isMahasiswa ? { isDosenOnly: false } : {}),
      },
    }),
  ]);

  let recentBookingsRaw;
  let verifierPendingCount = 0;
  let verifierApprovedCount = 0;

  if (isVerifier && user.unit) {
    [recentBookingsRaw, verifierPendingCount, verifierApprovedCount] = await Promise.all([
      prisma.booking.findMany({
        where: { authority: user.unit, status: 'PENDING' },
        include: { room: true, user: true },
        orderBy: { createdAt: 'desc' },
        take: 3,
      }),
      prisma.booking.count({ where: { authority: user.unit, status: 'PENDING' } }),
      prisma.booking.count({ where: { authority: user.unit, status: 'APPROVED' } }),
    ]);
  } else {
    recentBookingsRaw = await prisma.booking.findMany({
      where: { userId: user.id },
      include: { room: true, user: true },
      orderBy: { createdAt: 'desc' },
      take: 4,
    });
  }

  const recentBookings = recentBookingsRaw.map((b) => ({
    id: b.id,
    bookingCode: b.bookingCode,
    letterNumber: b.letterNumber,
    date: b.date,
    startTime: b.startTime,
    endTime: b.endTime,
    purposeTitle: b.purposeTitle,
    status: b.status,
    authority: b.authority,
    roomName: b.room.name,
    roomBuilding: b.room.building,
    userName: b.user.name,
    attachmentName: b.attachmentName,
  }));

  const navPendingCount = isVerifier
    ? verifierPendingCount
    : recentBookings.filter((b) => b.status === 'PENDING').length;

  return (
    <div className="min-h-screen w-full bg-white flex flex-col">
      <Navbar user={user} pendingCount={navPendingCount} />
      <HomeDashboardClient
        user={user}
        counts={{ kelas: kelasCount, lab: labCount, umum: umumCount, total: kelasCount + labCount + umumCount }}
        recentBookings={recentBookings}
        verifierPendingCount={verifierPendingCount}
        verifierApprovedCount={verifierApprovedCount}
      />
      <Footer />
    </div>
  );
}
