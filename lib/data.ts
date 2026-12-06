import "server-only";
import { createClient as createSupabase } from "@supabase/supabase-js";
import { hasSupabaseEnv, supabaseKey, supabaseUrl } from "./supabase/env";
import { PRODUCT_COLUMNS, type Category, type Product } from "./types";
import { byOrder } from "./utils";

// หน้าร้านอ่านเฉพาะข้อมูลที่เผยแพร่ (Row Level Security คุมให้อีกชั้น)
function publicClient() {
  return createSupabase(supabaseUrl(), supabaseKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function getCatalog(): Promise<{ products: Product[]; categories: Category[]; error?: string }> {
  if (!hasSupabaseEnv()) return { products: [], categories: [], error: "missing-env" };
  const db = publicClient();
  const [p, c] = await Promise.all([
    db.from("products").select(PRODUCT_COLUMNS).eq("is_published", true).limit(2000),
    db.from("categories").select("id,name,slug,parent_id,sort_order").order("sort_order").order("name"),
  ]);
  if (p.error || c.error) {
    console.error(p.error || c.error);
    return { products: [], categories: [], error: (p.error || c.error)!.message };
  }
  return {
    products: ((p.data || []) as Product[]).sort(byOrder),
    categories: (c.data || []) as Category[],
  };
}

export async function getProductBySlug(slug: string) {
  if (!hasSupabaseEnv()) return null;
  const db = publicClient();
  const { data } = await db
    .from("products")
    .select(PRODUCT_COLUMNS)
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  return (data as Product | null) ?? null;
}
