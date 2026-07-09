import { getSessionUser } from '@/lib/auth-server';
import { getCollection } from '@/lib/mongodb';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { planType, data } = await req.json();

    if (!planType || !data) {
      return NextResponse.json({ error: 'planType and data are required' }, { status: 400 });
    }

    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    if (planType === 'workout' && data.workouts) {
      const workoutsCol = await getCollection('workout_plans');
      await workoutsCol.updateOne(
        { user_id: user.id },
        {
          $set: {
            workouts: data.workouts,
            updated_at: new Date(),
          },
          $setOnInsert: {
            created_at: new Date(),
          }
        },
        { upsert: true }
      );
    } else if (planType === 'diet' && data.meals) {
      const dietsCol = await getCollection('diet_plans');
      await dietsCol.updateOne(
        { user_id: user.id },
        {
          $set: {
            meals: data.meals,
            updated_at: new Date(),
          },
          $setOnInsert: {
            created_at: new Date(),
          }
        },
        { upsert: true }
      );
    } else {
      return NextResponse.json({ error: 'Invalid plan type or data' }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Save plan error:', err);
    return NextResponse.json({ error: 'Failed to save plan' }, { status: 500 });
  }
}