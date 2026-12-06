import { NextResponse } from 'next/server';
import { getAdminDb, logAdminAudit, requireAdmin } from '@/lib/auth/require-admin';

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  try {
    const body = await request.json();
    const adminDb = await getAdminDb();
    const { data, error } = await adminDb
      .from('coupons')
      .insert({
        code: String(body.code).trim().toUpperCase(),
        discount_type: body.discount_type,
        discount_value: Number(body.discount_value),
        min_order_paise: Number(body.min_order_paise || 0),
        max_uses: body.max_uses ? Number(body.max_uses) : null,
        expires_at: body.expires_at || null,
        is_active: true,
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    await logAdminAudit(admin.userId, 'create_coupon', 'coupon', data.id, { code: data.code });
    return NextResponse.json({ coupon: data });
  } catch {
    return NextResponse.json({ error: 'Failed to create coupon' }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 });

  const adminDb = await getAdminDb();
  await adminDb.from('coupons').delete().eq('id', id);
  await logAdminAudit(admin.userId, 'delete_coupon', 'coupon', id);
  return NextResponse.json({ ok: true });
}
