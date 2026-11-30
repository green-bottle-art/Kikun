import { cookies } from 'next/headers';
import { prisma } from './prisma';
import { getSessionEmail, isValidSessionToken } from './session';

export const SESSION_COOKIE_NAME = 'kikun_session';

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!sessionToken) return null;
  const sessionEmail = getSessionEmail(sessionToken);
  if (!sessionEmail) return null;

  const user = await prisma.user.findUnique({
    where: { email: sessionEmail },
  });

  if (!user || !isValidSessionToken(sessionToken, user.passwordHash)) return null;
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    identifier: user.identifier,
    role: user.role,
    unit: user.unit,
    department: user.department,
    phone: user.phone,
    initials: user.initials,
    facultyId: user.facultyId,
  };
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
