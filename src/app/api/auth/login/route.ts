import { NextResponse } from 'next/server';
import { getCollection } from '@/lib/mongodb';
import { verifyPassword } from '@/lib/crypto';
import { cookies } from 'next/headers';
import crypto from 'crypto';
import { UserDoc, UserSession } from '@/lib/auth-server';

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const usersCol = await getCollection<UserDoc>('users');
    const user = await usersCol.findOne({ email: email.toLowerCase() });

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    // Generate session token
    const sessionToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30); // 30 days

    const sessionsCol = await getCollection<UserSession>('sessions');
    await sessionsCol.insertOne({
      _id: sessionToken,
      userId: user._id.toString(),
      expiresAt,
    });

    const cookieStore = await cookies();
    cookieStore.set('fitmentor-session', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      expires: expiresAt,
    });

    return NextResponse.json({
      success: true,
      user: {
        id: user._id.toString(),
        email: user.email,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ error: 'Failed to sign in' }, { status: 500 });
  }
}
