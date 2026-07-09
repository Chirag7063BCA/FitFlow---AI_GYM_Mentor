import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getCollection } from '@/lib/mongodb';
import { UserSession } from '@/lib/auth-server';

export async function POST() {
  try {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get('fitmentor-session')?.value;

    if (sessionToken) {
      const sessionsCol = await getCollection<UserSession>('sessions');
      await sessionsCol.deleteOne({ _id: sessionToken });
    }

    // Clear session cookie
    cookieStore.set('fitmentor-session', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      expires: new Date(0),
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Logout error:', err);
    return NextResponse.json({ error: 'Failed to sign out' }, { status: 500 });
  }
}
