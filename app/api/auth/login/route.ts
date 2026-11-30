import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { SESSION_COOKIE_NAME } from '@/lib/auth';
import { verifyPassword } from '@/lib/password';
import { createSessionToken } from '@/lib/session';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const credential = String(body.credential || '').trim();
    const password = typeof body.password === 'string' ? body.password : '';

    if (!credential || !password) {
      return NextResponse.json(
        { error: 'Identitas kampus dan kata sandi wajib diisi.' },
        { status: 400 }
      );
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: credential.toLowerCase() },
          { identifier: credential },
        ],
      },
    });

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { error: 'Email/ID atau kata sandi salah.' },
        { status: 401 }
      );
    }

    const res = NextResponse.json({
      user: {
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
      },
    });
    res.cookies.set(SESSION_COOKIE_NAME, createSessionToken(user.email, user.passwordHash), {
      httpOnly: true,
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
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
