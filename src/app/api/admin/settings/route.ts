import { NextResponse } from 'next/server';
import { getAdminDb, logAdminAudit, requireAdmin } from '@/lib/auth/require-admin';

export async function PATCH(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  try {
    const body = await request.json();
    const adminDb = await getAdminDb();

    if (body.instagram_post) {
      const { data: post, error } = await adminDb
        .from('instagram_posts')
        .insert({
          image_url: body.instagram_post.image_url,
          caption: body.instagram_post.caption || null,
          post_url:
            body.instagram_post.post_url ||
            'https://www.instagram.com/monster_artist_444/',
          is_active: true,
        })
        .select()
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ post });
    }

    const { error } = await adminDb
      .from('store_settings')
      .update(body)
      .eq('id', 1);

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    await logAdminAudit(admin.userId, 'update_settings', 'store_settings', '1', body);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Failed to update settings' }, { status: 400 });
  }
}
