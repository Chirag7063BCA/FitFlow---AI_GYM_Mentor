import { cookies } from 'next/headers';
import { getCollection } from './mongodb';
import { ObjectId } from 'mongodb';

export interface UserSession {
  _id: string; // The session token
  userId: string;
  expiresAt: Date;
}

export interface UserDoc {
  _id: ObjectId;
  email: string;
  passwordHash: string;
  createdAt: Date;
}

export interface SubscriptionDoc {
  _id?: ObjectId;
  userId: string;
  plan: 'free' | 'pro' | 'elite';
  status: string;
  currentPeriodEnd: Date | null;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  updatedAt: Date;
}

/**
 * Validates the current request's session cookie against MongoDB.
 * Returns user details and their active subscription status, or null.
 */
export async function getSessionUser() {
  try {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get('fitmentor-session')?.value;

    if (!sessionToken) {
      return null;
    }

    const sessionsCol = await getCollection<UserSession>('sessions');
    const session = await sessionsCol.findOne({ _id: sessionToken });

    if (!session) {
      return null;
    }

    // Check expiry
    if (new Date(session.expiresAt) < new Date()) {
      await sessionsCol.deleteOne({ _id: sessionToken });
      return null;
    }

    const usersCol = await getCollection<UserDoc>('users');
    const user = await usersCol.findOne({ _id: new ObjectId(session.userId) });

    if (!user) {
      return null;
    }

    // Fetch subscription details
    const subsCol = await getCollection<SubscriptionDoc>('subscriptions');
    const sub = await subsCol.findOne({ userId: session.userId });

    let plan: 'free' | 'pro' | 'elite' = 'free';
    let status = 'active';
    let currentPeriodEnd: Date | null = null;

    if (sub) {
      const isExpired = sub.currentPeriodEnd && new Date(sub.currentPeriodEnd) < new Date();
      plan = isExpired ? 'free' : sub.plan;
      status = isExpired ? 'expired' : sub.status;
      currentPeriodEnd = sub.currentPeriodEnd;
    }

    return {
      id: user._id.toString(),
      email: user.email,
      subscription: {
        plan,
        status,
        currentPeriodEnd: currentPeriodEnd ? currentPeriodEnd.toISOString() : null,
      },
    };
  } catch (err) {
    console.error('getSessionUser error:', err);
    return null;
  }
}
