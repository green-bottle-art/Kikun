import { cookies } from 'next/headers';
import { prisma } from './prisma';

export const SESSION_COOKIE_NAME = 'kikun_session';

export const SIMULATION_ACCOUNTS = [
  {
    email: '22.11.4821@students.amikom.ac.id',
    label: 'Mahasiswa',
    group: 'pemohon',
    name: 'Fitra Anom',
    identifier: '22.11.4821',
  },
  {
    email: 'budi.santoso@amikom.ac.id',
    label: 'Dosen',
    group: 'pemohon',
    name: 'Budi Santoso, M.Kom',
    identifier: '190302415',
  },
  {
    email: 'admin.daak@amikom.ac.id',
    label: 'Admin DAAK',
    group: 'verifikator',
    name: 'Admin DAAK',
    identifier: 'DAAK-01',
  },
  {
    email: 'admin.uptlab@amikom.ac.id',
    label: 'Admin UPT Lab',
    group: 'verifikator',
    name: 'Admin UPT Lab',
    identifier: 'UPTLAB-01',
  },
  {
    email: 'admin.rektorat@amikom.ac.id',
    label: 'Admin Rektorat',
    group: 'verifikator',
    name: 'Admin Rektorat',
    identifier: 'REKTORAT-01',
  },
] as const;

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const sessionEmail = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!sessionEmail) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { email: sessionEmail },
  });

  return user;
}

export function isVerifierRole(role: string): boolean {
  return role === 'ADMIN_DAAK' || role === 'ADMIN_UPT_LAB' || role === 'ADMIN_REKTORAT';
}

export function getAuthorityLabel(authority: string): string {
  switch (authority) {
    case 'DAAK':
      return 'DAAK (Direktorat Administrasi Akademik & Kemahasiswaan)';
    case 'UPT_LAB':
      return 'UPT Lab (Unit Pelaksana Teknis Laboratorium)';
    case 'REKTORAT':
      return 'Rektorat (Sekretariat & Fasilitas Umum)';
    default:
      return authority;
  }
}
