import { createAdminClient, createClient, isSupabaseConfigured } from '@/lib/supabase/server';

export interface AdminContext {
  userId: string;
  email: string | undefined;
  role: 'super_admin' | 'manager' | 'fulfillment';
}

export async function requireAdmin(): Promise<AdminContext | null> {
  if (!isSupabaseConfigured()) return null;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return null;

    // Use the authenticated user's client (RLS allows admins to read their own admin_roles row)
    // or service-role client if configured.
    const hasServiceKey = Boolean(
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
        process.env.SUPABASE_SERVICE_ROLE_KEY.trim().length > 0
    );
    const db = hasServiceKey ? createAdminClient() : supabase;

    const { data: roleRow } = await db
      .from('admin_roles')
      .select('role')
      .eq('user_id', user.id)
      .single();

    if (!roleRow) return null;

    return {
      userId: user.id,
      email: user.email,
      role: roleRow.role as AdminContext['role'],
    };
  } catch {
    return null;
  }
}

export async function getAdminDb() {
  const hasServiceKey = Boolean(
    process.env.SUPABASE_SERVICE_ROLE_KEY &&
      process.env.SUPABASE_SERVICE_ROLE_KEY.trim().length > 0
  );
  return hasServiceKey ? createAdminClient() : await createClient();
}

export async function logAdminAudit(
  actorId: string,
  action: string,
  entityType: string,
  entityId: string | null,
  metadata: Record<string, unknown> = {}
) {
  try {
    const hasServiceKey = Boolean(
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
        process.env.SUPABASE_SERVICE_ROLE_KEY.trim().length > 0
    );
    const db = hasServiceKey ? createAdminClient() : await createClient();
    await db.from('audit_logs').insert({
      actor_id: actorId,
      action,
      entity_type: entityType,
      entity_id: entityId,
      metadata,
    });
  } catch {
    // non-fatal
  }
}
