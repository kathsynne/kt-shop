"use client";

import { createClient } from "./supabase/client";
import { PRODUCT_COLUMNS, type Category, type Product } from "./types";

export async function loadAll() {
  const db = createClient();
  const [p, c] = await Promise.all([
    db.from("products").select(PRODUCT_COLUMNS).order("sort_order").order("created_at", { ascending: false }).limit(5000),
    db.from("categories").select("id,name,slug,parent_id,sort_order").order("sort_order").order("name"),
  ]);
  if (p.error) throw p.error;
  if (c.error) throw c.error;
  return { products: (p.data || []) as Product[], categories: (c.data || []) as Category[] };
}

export const BUCKET = "product-images";

export async function removeImage(path: string | null) {
  if (!path) return;
  await createClient().storage.from(BUCKET).remove([path]);
}

/** ชื่อหมวดแบบเรียงตามโครงสร้าง ใช้ในตัวเลือก */
export function categoryOptions(categories: Category[]) {
  const tops = categories.filter((c) => !c.parent_id);
  const out: { id: string; label: string }[] = [];
  for (const t of tops) {
    out.push({ id: t.id, label: t.name });
    for (const s of categories.filter((c) => c.parent_id === t.id)) out.push({ id: s.id, label: `${t.name} / ${s.name}` });
  }
  return out;
}
