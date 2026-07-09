import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth-server';
import { getCollection } from '@/lib/mongodb';

export async function GET() {
  try {
    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const workoutsCol = await getCollection('workout_plans');
    const dietsCol = await getCollection('diet_plans');

    const [workoutDoc, dietDoc] = await Promise.all([
      workoutsCol.findOne({ user_id: user.id }),
      dietsCol.findOne({ user_id: user.id }),
    ]);

    return NextResponse.json({
      workoutPlan: workoutDoc?.workouts ?? [],
      dietPlan: dietDoc?.meals ?? [],
    });
  } catch (err) {
    console.error('get-plans error:', err);
    return NextResponse.json({ error: 'Failed to retrieve plans' }, { status: 500 });
  }
}
