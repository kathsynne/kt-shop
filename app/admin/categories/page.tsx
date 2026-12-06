"use client";

import { useEffect, useState } from "react";
import { loadAll } from "@/lib/admin-data";
import { createClient } from "@/lib/supabase/client";
import type { Category, Product } from "@/lib/types";
import { slugify } from "@/lib/utils";

type Draft = { name: string; parent_id: string; sort_order: string };

export default function CategoriesPage() {
  const db = createClient();
  const [cats, setCats] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [add, setAdd] = useState<Draft>({ name: "", parent_id: "", sort_order: "0" });
  const [msg, setMsg] = useState<{ t: "ok" | "err"; s: string } | null>(null);
  const [loading, setLoading] = useState(true);

  function refresh() {
    return loadAll()
      .then((d) => {
        setCats(d.categories);
        setProducts(d.products);
        setDrafts(
          Object.fromEntries(
            d.categories.map((c) => [c.id, { name: c.name, parent_id: c.parent_id || "", sort_order: String(c.sort_order) }]),
          ),
        );
      })
      .catch((e: Error) => setMsg({ t: "err", s: e.message }))
      .finally(() => setLoading(false));
  }
  useEffect(() => {
    refresh();
     
  }, []);

  const tops = cats.filter((c) => !c.parent_id);
  const ordered = tops.flatMap((t) => [t, ...cats.filter((c) => c.parent_id === t.id)]);
  const orphans = cats.filter((c) => c.parent_id && !cats.some((t) => t.id === c.parent_id));
  const count = (id: string) => products.filter((p) => p.category_id === id).length;

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const name = add.name.trim();
    if (!name) return;
    let slug = slugify(name);
    if (cats.some((c) => c.slug === slug)) slug = `${slug}-${Math.random().toString(36).slice(2, 5)}`;
    const { error } = await db.from("categories").insert({
      name,
      slug,
      parent_id: add.parent_id || null,
      sort_order: parseInt(add.sort_order, 10) || 0,
    });
    if (error) return setMsg({ t: "err", s: "เพิ่มไม่สำเร็จ: " + error.message });
    setAdd({ name: "", parent_id: add.parent_id, sort_order: "0" });
    setMsg({ t: "ok", s: `เพิ่มหมวด “${name}” แล้ว` });
    refresh();
  }

  async function save(c: Category) {
    const d = drafts[c.id];
    if (!d.name.trim()) return setMsg({ t: "err", s: "ชื่อหมวดห้ามว่าง" });
    if (d.parent_id === c.id) return setMsg({ t: "err", s: "หมวดเป็นหมวดย่อยของตัวเองไม่ได้" });
    if (d.parent_id && cats.some((x) => x.parent_id === c.id))
      return setMsg({ t: "err", s: "หมวดนี้มีหมวดย่อยอยู่ จึงย้ายไปเป็นหมวดย่อยไม่ได้" });
    const { error } = await db
      .from("categories")
      .update({ name: d.name.trim(), parent_id: d.parent_id || null, sort_order: parseInt(d.sort_order, 10) || 0 })
      .eq("id", c.id);
    if (error) return setMsg({ t: "err", s: "บันทึกไม่สำเร็จ: " + error.message });
    setMsg({ t: "ok", s: "บันทึกแล้ว" });
    refresh();
  }

  async function remove(c: Category) {
    const n = count(c.id);
    const subs = cats.filter((x) => x.parent_id === c.id).length;
    const warn = [
      n ? `สินค้า ${n} ชิ้นจะกลายเป็น “ไม่มีหมวด”` : "",
      subs ? `หมวดย่อย ${subs} หมวดจะกลายเป็นหมวดหลัก` : "",
    ]
      .filter(Boolean)
      .join(" และ ");
    if (!window.confirm(`ลบหมวด “${c.name}”?${warn ? " " + warn : ""}`)) return;
    const { error } = await db.from("categories").delete().eq("id", c.id);
    if (error) return setMsg({ t: "err", s: "ลบไม่สำเร็จ: " + error.message });
    setMsg({ t: "ok", s: "ลบแล้ว" });
    refresh();
  }

  const setD = (id: string, k: keyof Draft, v: string) => setDrafts((x) => ({ ...x, [id]: { ...x[id], [k]: v } }));

  return (
    <>
      <h1>หมวดหมู่</h1>
      {msg ? <div className={"msg " + msg.t}>{msg.s}</div> : null}

      <form className="panel" onSubmit={create} style={{ marginBottom: 18 }}>
        <div className="eyebrow" style={{ marginBottom: 10 }}>เพิ่มหมวดใหม่</div>
        <div className="toolbar" style={{ marginBottom: 0 }}>
          <input className="input" placeholder="ชื่อหมวด เช่น Audio" value={add.name} onChange={(e) => setAdd({ ...add, name: e.target.value })} />
          <select className="select" value={add.parent_id} onChange={(e) => setAdd({ ...add, parent_id: e.target.value })} aria-label="อยู่ใต้หมวด">
            <option value="">เป็นหมวดหลัก</option>
            {tops.map((t) => (
              <option key={t.id} value={t.id}>
                หมวดย่อยของ {t.name}
              </option>
            ))}
          </select>
          <input className="input" style={{ flex: "0 1 110px" }} inputMode="numeric" placeholder="ลำดับ" aria-label="ลำดับ" value={add.sort_order} onChange={(e) => setAdd({ ...add, sort_order: e.target.value })} />
          <button className="btn sm">เพิ่ม</button>
        </div>
      </form>

      <div className="panel">
        {loading ? <p className="muted">กำลังโหลด…</p> : null}
        {!loading && cats.length === 0 ? <div className="empty">ยังไม่มีหมวดหมู่</div> : null}
        {[...ordered, ...orphans].map((c) => {
          const d = drafts[c.id];
          if (!d) return null;
          return (
            <div className="crow" key={c.id} style={c.parent_id ? { paddingLeft: 18 } : undefined}>
              <input className="input" aria-label="ชื่อหมวด" value={d.name} onChange={(e) => setD(c.id, "name", e.target.value)} />
              <select className="select" aria-label="อยู่ใต้หมวด" value={d.parent_id} onChange={(e) => setD(c.id, "parent_id", e.target.value)}>
                <option value="">หมวดหลัก</option>
                {tops
                  .filter((t) => t.id !== c.id)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      ใต้ {t.name}
                    </option>
                  ))}
              </select>
              <input className="input" aria-label="ลำดับ" inputMode="numeric" value={d.sort_order} onChange={(e) => setD(c.id, "sort_order", e.target.value)} />
              <div className="acts">
                <span className="muted" style={{ fontSize: 12, alignSelf: "center", whiteSpace: "nowrap" }}>
                  {count(c.id)} ชิ้น
                </span>
                <button className="btn ghost sm" onClick={() => save(c)}>
                  บันทึก
                </button>
                <button className="btn danger sm" onClick={() => remove(c)}>
                  ลบ
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
