import { NextRequest, NextResponse } from 'next/server';
import { getUserByEmail, verifyUserPassword, createSession } from '@/lib/auth';
import { hashPassword } from '@/lib/crypto';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    const user = await getUserByEmail(email);
    if (!user) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const passwordHash = await hashPassword(password);
    const valid = await verifyUserPassword(email, passwordHash);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const sessionId = await createSession(user.id, 30 * 24 * 60 * 60 * 1000); // 30 days

    const response = NextResponse.json({ success: true, user: { id: user.id, email: user.email } });
    response.cookies.set('wt_session', sessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60, // 30 days
    });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Login failed.' }, { status: 500 });
  }
}
