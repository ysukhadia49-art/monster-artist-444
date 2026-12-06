import { NextResponse } from 'next/server';
import { getAdminDb, logAdminAudit, requireAdmin } from '@/lib/auth/require-admin';
import { slugify } from '@/lib/utils/format';

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  try {
    const body = await request.json();
    const adminDb = await getAdminDb();
    const { data, error } = await adminDb
      .from('collections')
      .insert({
        name: body.name,
        slug: body.slug ? slugify(body.slug) : slugify(body.name),
        description: body.description || null,
        image_url: body.image_url || null,
        sort_order: Number(body.sort_order || 0),
        is_active: true,
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    await logAdminAudit(admin.userId, 'create_collection', 'collection', data.id);
    return NextResponse.json({ collection: data });
  } catch {
    return NextResponse.json({ error: 'Failed' }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  try {
    const body = await request.json();
    const { id, ...updates } = body;
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 });

    const adminDb = await getAdminDb();
    const { data, error } = await adminDb
      .from('collections')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    await logAdminAudit(admin.userId, 'update_collection', 'collection', id);
    return NextResponse.json({ collection: data });
  } catch {
    return NextResponse.json({ error: 'Failed' }, { status: 400 });
  }
}
