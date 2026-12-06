import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminDb, logAdminAudit, requireAdmin } from '@/lib/auth/require-admin';
import { slugify } from '@/lib/utils/format';

const productSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().min(2).max(200),
  sku: z.string().min(2).max(60),
  slug: z.string().optional(),
  regular_price_paise: z.number().int().nonnegative(),
  sale_price_paise: z.number().int().nonnegative().nullable().optional(),
  description: z.string().max(4000).nullable().optional(),
  video_url: z.string().nullable().optional(),
  dimensions: z.string().max(120).nullable().optional(),
  material: z.string().max(120).nullable().optional(),
  lighting_specs: z.string().max(200).nullable().optional(),
  power_source: z.string().max(120).nullable().optional(),
  dispatch_time: z.string().max(120).nullable().optional(),
  care_instructions: z.string().max(1000).nullable().optional(),
  shipping_weight_grams: z.number().int().nonnegative().nullable().optional(),
  customization_available: z.boolean().optional(),
  is_published: z.boolean().optional(),
  is_featured: z.boolean().optional(),
  is_archived: z.boolean().optional(),
  collection_id: z.string().uuid().nullable().optional(),
  category_id: z.string().uuid().nullable().optional(),
  stock_quantity: z.number().int().nonnegative().optional(),
  image_url: z.string().nullable().optional(),
  lights_off_url: z.string().nullable().optional(),
  variant_color_name: z.string().optional(),
  variant_color_hex: z.string().optional(),
});

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  try {
    const body = await request.json();
    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid product data' },
        { status: 400 }
      );
    }

    const adminDb = await getAdminDb();
    const slug = parsed.data.slug ? slugify(parsed.data.slug) : slugify(parsed.data.title);

    const { data: product, error } = await adminDb
      .from('products')
      .insert({
        title: parsed.data.title.trim(),
        sku: parsed.data.sku.trim().toUpperCase(),
        slug,
        regular_price_paise: parsed.data.regular_price_paise,
        sale_price_paise: parsed.data.sale_price_paise ?? null,
        description: parsed.data.description ?? null,
        video_url: parsed.data.video_url || null,
        dimensions: parsed.data.dimensions || null,
        material: parsed.data.material || null,
        lighting_specs: parsed.data.lighting_specs || null,
        power_source: parsed.data.power_source || null,
        dispatch_time: parsed.data.dispatch_time || null,
        care_instructions: parsed.data.care_instructions || null,
        shipping_weight_grams: parsed.data.shipping_weight_grams ?? null,
        customization_available: parsed.data.customization_available ?? false,
        is_published: parsed.data.is_published ?? false,
        is_featured: parsed.data.is_featured ?? false,
        collection_id: parsed.data.collection_id || null,
        category_id: parsed.data.category_id || null,
      })
      .select()
      .single();

    if (error || !product) {
      return NextResponse.json({ error: error?.message || 'Insert failed' }, { status: 500 });
    }

    // Create default inventory
    await adminDb.from('inventory').insert({
      product_id: product.id,
      variant_id: null,
      stock_quantity: parsed.data.stock_quantity ?? 0,
    });

    // Optional primary image
    if (parsed.data.image_url) {
      await adminDb.from('product_images').insert({
        product_id: product.id,
        url: parsed.data.image_url,
        is_primary: true,
        is_lights_on: true,
        sort_order: 0,
      });
    }

    if (parsed.data.lights_off_url) {
      await adminDb.from('product_images').insert({
        product_id: product.id,
        url: parsed.data.lights_off_url,
        is_primary: false,
        is_lights_off: true,
        sort_order: 1,
      });
    }

    // Optional initial colour variant
    if (parsed.data.variant_color_name && parsed.data.variant_color_hex) {
      const { data: variant } = await adminDb
        .from('product_variants')
        .insert({
          product_id: product.id,
          color_name: parsed.data.variant_color_name,
          color_hex: parsed.data.variant_color_hex,
        })
        .select()
        .single();

      if (variant) {
        await adminDb.from('inventory').insert({
          product_id: product.id,
          variant_id: variant.id,
          stock_quantity: parsed.data.stock_quantity ?? 0,
        });
      }
    }

    await logAdminAudit(admin.userId, 'create_product', 'product', product.id, {
      title: product.title,
    });

    return NextResponse.json({ product });
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  try {
    const body = await request.json();
    const { id, stock_quantity, ...updates } = body;
    if (!id) {
      return NextResponse.json({ error: 'Product ID required' }, { status: 400 });
    }

    const adminDb = await getAdminDb();
    const { data: product, error } = await adminDb
      .from('products')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (typeof stock_quantity === 'number' && stock_quantity >= 0) {
      const { data: existingInv } = await adminDb
        .from('inventory')
        .select('id')
        .eq('product_id', id);

      if (existingInv && existingInv.length > 0) {
        await adminDb
          .from('inventory')
          .update({ stock_quantity })
          .eq('id', existingInv[0].id);
      } else {
        await adminDb.from('inventory').insert({
          product_id: id,
          variant_id: null,
          stock_quantity,
        });
      }
    }

    await logAdminAudit(admin.userId, 'update_product', 'product', id, updates);
    return NextResponse.json({ product });
  } catch {
    return NextResponse.json({ error: 'Update failed' }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 });

    const adminDb = await getAdminDb();
    await adminDb.from('products').update({ is_archived: true, is_published: false }).eq('id', id);
    await logAdminAudit(admin.userId, 'archive_product', 'product', id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Archive failed' }, { status: 400 });
  }
}
