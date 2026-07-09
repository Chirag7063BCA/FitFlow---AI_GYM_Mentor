import { getSessionUser } from '@/lib/auth-server';
import { getCollection } from '@/lib/mongodb';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { planType } = await req.json();

    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    if (planType === 'workout') {
      const workoutsCol = await getCollection('workout_plans');
      await workoutsCol.deleteOne({ user_id: user.id });
    } else if (planType === 'diet') {
      const dietsCol = await getCollection('diet_plans');
      await dietsCol.deleteOne({ user_id: user.id });
    } else if (planType === 'all') {
      const workoutsCol = await getCollection('workout_plans');
      const dietsCol = await getCollection('diet_plans');
      await Promise.all([
        workoutsCol.deleteOne({ user_id: user.id }),
        dietsCol.deleteOne({ user_id: user.id }),
      ]);
    } else {
      return NextResponse.json({ error: 'Invalid plan type' }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Delete plan error:', err);
    return NextResponse.json({ error: 'Failed to delete plan' }, { status: 500 });
  }
}
