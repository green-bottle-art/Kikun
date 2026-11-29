import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { SESSION_COOKIE_NAME } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const credential = String(body.credential || '').trim();

    if (!credential) {
      return NextResponse.json(
        { error: 'Identitas kampus wajib diisi.' },
        { status: 400 }
      );
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: credential },
          { identifier: credential },
        ],
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'Kredensial tidak ditemukan. Silakan pilih salah satu dari 5 akun simulasi.' },
        { status: 401 }
      );
    }

    const res = NextResponse.json({ user });
    res.cookies.set(SESSION_COOKIE_NAME, user.email, {
      httpOnly: false,
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
      sameSite: 'lax',
    });
    return res;
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ error: 'Terjadi kesalahan saat masuk.' }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}
