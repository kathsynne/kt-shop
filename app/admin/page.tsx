"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { categoryOptions, loadAll, removeImage } from "@/lib/admin-data";
import { createClient } from "@/lib/supabase/client";
import type { Category, Product } from "@/lib/types";
import { categoryLabel, formatPrice, searchText } from "@/lib/utils";

export default function AdminHome() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [status, setStatus] = useState("all");

  useEffect(() => {
    loadAll()
      .then((d) => {
        setProducts(d.products);
        setCategories(d.categories);
      })
      .catch((e) => setErr(e.message || "โหลดข้อมูลไม่สำเร็จ"));
  }, []);

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const list = products || [];
  const stats = [
    { n: list.length, l: "สินค้าทั้งหมด" },
    { n: list.filter((p) => p.is_published).length, l: "เผยแพร่อยู่" },
    { n: categories.length, l: "หมวดหมู่" },
    { n: list.filter((p) => p.is_featured).length, l: "สินค้าแนะนำ" },
  ];
  const perCat = categories
    .filter((c) => !c.parent_id)
    .map((c) => ({
      c,
      n: list.filter((p) => {
        const pc = p.category_id ? catMap.get(p.category_id) : undefined;
        return pc && (pc.id === c.id || pc.parent_id === c.id);
      }).length,
    }));
  const uncategorized = list.filter((p) => !p.category_id).length;

  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = list.filter((p) => {
    if (cat !== "all") {
      const pc = p.category_id ? catMap.get(p.category_id) : undefined;
      if (cat === "none" ? !!p.category_id : !(pc && (pc.id === cat || pc.parent_id === cat))) return false;
    }
    if (status === "pub" && !p.is_published) return false;
    if (status === "hidden" && p.is_published) return false;
    if (status === "featured" && !p.is_featured) return false;
    const t = searchText(p, catMap);
    return terms.every((x) => t.includes(x));
  });

  async function toggle(p: Product, field: "is_published" | "is_featured") {
    const next = !p[field];
    setProducts((ps) => ps!.map((x) => (x.id === p.id ? { ...x, [field]: next } : x)));
    const { error } = await createClient().from("products").update({ [field]: next }).eq("id", p.id);
    if (error) {
      setErr("บันทึกไม่สำเร็จ: " + error.message);
      setProducts((ps) => ps!.map((x) => (x.id === p.id ? { ...x, [field]: !next } : x)));
    }
  }

  async function remove(p: Product) {
    if (!window.confirm(`ลบ “${p.name}” ถาวร? กู้คืนไม่ได้ (ถ้าแค่อยากซ่อน ให้กด “ซ่อน” แทน)`)) return;
    const { error } = await createClient().from("products").delete().eq("id", p.id);
    if (error) {
      setErr("ลบไม่สำเร็จ: " + error.message);
      return;
    }
    await removeImage(p.image_path);
    setProducts((ps) => ps!.filter((x) => x.id !== p.id));
  }

  return (
    <>
      <h1>ภาพรวม</h1>
      {err ? <div className="msg err">{err}</div> : null}

      <div className="stats">
        {stats.map((s) => (
          <div key={s.l} className="panel stat">
            <div className="n">{products ? s.n : "–"}</div>
            <div className="l">{s.l}</div>
          </div>
        ))}
      </div>

      <div className="panel" style={{ marginBottom: 18 }}>
        <div className="eyebrow" style={{ marginBottom: 10 }}>จำนวนสินค้าในแต่ละหมวด</div>
        <div className="tags">
          {perCat.map(({ c, n }) => (
            <span key={c.id}>
              {c.name} · {n}
            </span>
          ))}
          {uncategorized ? <span>ไม่มีหมวด · {uncategorized}</span> : null}
        </div>
      </div>

      <div className="panel">
        <div className="toolbar">
          <input className="input" type="search" placeholder="ค้นหาในหลังบ้าน" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="select" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="กรองหมวด">
            <option value="all">ทุกหมวด</option>
            {categoryOptions(categories).map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
            <option value="none">ไม่มีหมวด</option>
          </select>
          <select className="select" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="กรองสถานะ">
            <option value="all">ทุกสถานะ</option>
            <option value="pub">เผยแพร่</option>
            <option value="hidden">ซ่อน</option>
            <option value="featured">แนะนำ</option>
          </select>
          <Link href="/admin/products/new" className="btn sm">
            + เพิ่มสินค้า
          </Link>
        </div>

        {products === null && !err ? <p className="muted">กำลังโหลด…</p> : null}
        {products && shown.length === 0 ? (
          <div className="empty">
            {list.length ? "ไม่พบสินค้าที่ตรงเงื่อนไข" : "ยังไม่มีสินค้า เริ่มเพิ่มชิ้นแรกได้เลย"}
          </div>
        ) : null}

        <div className="plist">
          {shown.map((p) => (
            <div className="prow" key={p.id}>
              <div className="thumb">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.image_url ? <img src={p.image_url} alt="" /> : null}
              </div>
              <div style={{ minWidth: 0 }}>
                <div className="name">{p.name}</div>
                <div className="meta">
                  <span>{categoryLabel(p.category_id, catMap) || "ไม่มีหมวด"}</span>
                  {p.price !== null ? <span>{formatPrice(p.price)}</span> : null}
                  <span>ลำดับ {p.sort_order}</span>
                  <span className={"pill " + (p.is_published ? "" : "off")}>{p.is_published ? "เผยแพร่" : "ซ่อนอยู่"}</span>
                  {p.is_featured ? <span className="pill on">แนะนำ</span> : null}
                </div>
              </div>
              <div className="acts">
                <Link className="btn ghost sm" href={`/admin/products/${p.id}`}>
                  แก้ไข
                </Link>
                <button className="btn ghost sm" onClick={() => toggle(p, "is_published")}>
                  {p.is_published ? "ซ่อน" : "เผยแพร่"}
                </button>
                <button className="btn ghost sm" onClick={() => toggle(p, "is_featured")}>
                  {p.is_featured ? "เลิกแนะนำ" : "ตั้งเป็นแนะนำ"}
                </button>
                {p.is_published ? (
                  <a className="btn ghost sm" href={`/p/${encodeURIComponent(p.slug)}`} target="_blank" rel="noopener">
                    ดู ↗
                  </a>
                ) : null}
                <button className="btn danger sm" onClick={() => remove(p)}>
                  ลบ
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
