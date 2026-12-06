import { NextResponse } from 'next/server';
import { z } from 'zod';
import { checkPinServiceability } from '@/lib/shipping/shiprocket';

const schema = z.object({
  pinCode: z.string().min(6).max(6),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          validFormat: false,
          serviceable: false,
          message: 'Please enter a valid 6-digit Indian PIN code.',
          estimatedDelivery: null,
          courierAvailable: null,
        },
        { status: 400 }
      );
    }

    const result = await checkPinServiceability(parsed.data.pinCode);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}
