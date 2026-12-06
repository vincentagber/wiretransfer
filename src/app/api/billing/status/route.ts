import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth';
import { getPlanForUser } from '@/lib/billing';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    const plan = await getPlanForUser(user?.id ?? null);
    return NextResponse.json({ plan, email: user?.email ?? null });
  } catch (error) {
    console.error('Unable to read billing status:', error);
    return NextResponse.json(
      { error: 'Could not load your plan status.' },
      { status: 500 }
    );
  }
}
