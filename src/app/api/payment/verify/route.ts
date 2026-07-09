import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth-server';
import { getCollection } from '@/lib/mongodb';

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, plan } = await req.json();

    const isMock = razorpay_order_id?.startsWith('mock_order_');
    if (!isMock) {
      const body = razorpay_order_id + '|' + razorpay_payment_id;
      const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
        .update(body)
        .digest('hex');

      if (expectedSignature !== razorpay_signature) {
        return NextResponse.json({ error: 'Invalid payment signature' }, { status: 400 });
      }
    }

    const isYearly = plan.includes('yearly');
    const planTier = plan.includes('elite') ? 'elite' : 'pro';
    const periodEnd = new Date();
    periodEnd.setMonth(periodEnd.getMonth() + (isYearly ? 12 : 1));

    const subsCol = await getCollection('subscriptions');
    await subsCol.updateOne(
      { userId: user.id },
      {
        $set: {
          plan: planTier,
          status: 'active',
          razorpayOrderId: razorpay_order_id,
          razorpayPaymentId: razorpay_payment_id,
          currentPeriodEnd: periodEnd,
          updatedAt: new Date(),
        }
      },
      { upsert: true }
    );

    return NextResponse.json({ success: true, plan: planTier });
  } catch (err) {
    console.error('verify error:', err);
    return NextResponse.json({ error: 'Verification failed' }, { status: 500 });
  }
}