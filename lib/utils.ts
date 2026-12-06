import type { Category, Product } from "./types";

/** ทำ slug ให้อ่านง่าย รองรับภาษาไทย ถ้าไม่เหลืออะไรเลยจะสุ่มให้ */
export function slugify(input: string) {
  const s = input
    .normalize("NFC")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9฀-๿]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return s || Math.random().toString(36).slice(2, 10);
}

export function formatPrice(p: number | null | undefined) {
  if (p === null || p === undefined || Number.isNaN(Number(p))) return "";
  return "฿" + Number(p).toLocaleString("th-TH", { maximumFractionDigits: 2 });
}

export function isHttpUrl(u: string | null | undefined) {
  if (!u) return false;
  try {
    const x = new URL(u);
    return x.protocol === "https:" || x.protocol === "http:";
  } catch {
    return false;
  }
}

export function splitList(s: string) {
  return s
    .split(/[,\n]/)
    .map((x) => x.trim())
    .filter(Boolean);
}

/** ลำดับการแสดงผล: ตัวเลขลำดับน้อยก่อน แล้วใหม่ก่อน */
export function byOrder(a: Product, b: Product) {
  return a.sort_order - b.sort_order || b.created_at.localeCompare(a.created_at);
}

/** ข้อความรวมสำหรับค้นหา */
export function searchText(p: Product, cats: Map<string, Category>) {
  const c = p.category_id ? cats.get(p.category_id) : undefined;
  const parent = c?.parent_id ? cats.get(c.parent_id) : undefined;
  return [
    p.name,
    p.short_description,
    p.description,
    p.keywords,
    ...(p.tags || []),
    ...(p.highlights || []),
    c?.name,
    parent?.name,
  ]
    .filter(Boolean)
    .join(" ")
    .normalize("NFC")
    .toLowerCase();
}

export function categoryLabel(id: string | null, cats: Map<string, Category>) {
  if (!id) return "";
  const c = cats.get(id);
  if (!c) return "";
  const parent = c.parent_id ? cats.get(c.parent_id) : undefined;
  return parent ? `${parent.name} / ${c.name}` : c.name;
}
