"use client";

import { useDeferredValue, useMemo, useState } from "react";
import type { Category, Product } from "@/lib/types";
import { categoryLabel, searchText } from "@/lib/utils";
import ProductCard from "./ProductCard";

export default function Storefront({
  products,
  categories,
}: {
  products: Product[];
  categories: Category[];
}) {
  const [q, setQ] = useState("");
  const [top, setTop] = useState<string>("all");
  const [sub, setSub] = useState<string>("all");
  const dq = useDeferredValue(q);

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const tops = useMemo(() => categories.filter((c) => !c.parent_id), [categories]);
  const subsOf = (id: string) => categories.filter((c) => c.parent_id === id);
  const index = useMemo(
    () => products.map((p) => ({ p, text: searchText(p, catMap) })),
    [products, catMap],
  );

  // หมวดหลักของสินค้าแต่ละชิ้น (ถ้าอยู่ในหมวดย่อย นับเข้าหมวดแม่ด้วย)
  const topOf = (p: Product) => {
    const c = p.category_id ? catMap.get(p.category_id) : undefined;
    return c ? c.parent_id || c.id : null;
  };
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of products) {
      const t = topOf(p);
      if (t) m.set(t, (m.get(t) || 0) + 1);
      if (p.category_id && p.category_id !== t) m.set(p.category_id, (m.get(p.category_id) || 0) + 1);
    }
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products, catMap]);

  const terms = dq.normalize("NFC").toLowerCase().split(/\s+/).filter(Boolean);
  const filtering = terms.length > 0 || top !== "all";
  const results = index
    .filter(({ p, text }) => {
      if (top !== "all" && topOf(p) !== top) return false;
      if (sub !== "all" && p.category_id !== sub) return false;
      return terms.every((t) => text.includes(t));
    })
    .map((x) => x.p);

  const featured = products.filter((p) => p.is_featured).slice(0, 6);
  const latest = [...products].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 8);
  const label = (p: Product) => categoryLabel(p.category_id, catMap);
  const visibleTops = tops.filter((c) => counts.get(c.id));
  const subs = top !== "all" ? subsOf(top).filter((c) => counts.get(c.id)) : [];

  const reset = () => {
    setQ("");
    setTop("all");
    setSub("all");
  };

  return (
    <>
      <section className="hero kt-wrap">
        <span className="eyebrow">KT · Curated Finds</span>
        <h1>
          Curated <em>finds</em>
        </h1>
        <p>ของที่ใช้จริง และอยากบอกต่อ — ค้นหา เลือกหมวด แล้วกดไปซื้อที่ร้านต้นทางได้เลย</p>
        <form className="search" role="search" onSubmit={(e) => e.preventDefault()}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ค้นหาสินค้า เช่น หูฟัง, gym, skincare"
            aria-label="ค้นหาสินค้า"
          />
          {q ? (
            <button type="button" onClick={() => setQ("")}>
              ล้าง
            </button>
          ) : null}
        </form>
      </section>

      <section className="kt-wrap" aria-label="หมวดหมู่สินค้า">
        <span className="eyebrow">Explore categories</span>
        <div className="cats" role="toolbar" style={{ marginTop: 10 }}>
          <button
            className="chip"
            aria-pressed={top === "all"}
            onClick={() => {
              setTop("all");
              setSub("all");
            }}
          >
            ทั้งหมด<small>{products.length}</small>
          </button>
          {visibleTops.map((c) => (
            <button
              key={c.id}
              className="chip"
              aria-pressed={top === c.id}
              onClick={() => {
                setTop(c.id);
                setSub("all");
              }}
            >
              {c.name}
              <small>{counts.get(c.id)}</small>
            </button>
          ))}
        </div>
        {subs.length ? (
          <div className="cats subcats" role="toolbar" aria-label="หมวดย่อย">
            <button className="chip" aria-pressed={sub === "all"} onClick={() => setSub("all")}>
              ทั้งหมดในหมวดนี้
            </button>
            {subs.map((c) => (
              <button key={c.id} className="chip" aria-pressed={sub === c.id} onClick={() => setSub(c.id)}>
                {c.name}
              </button>
            ))}
          </div>
        ) : null}
      </section>

      {products.length === 0 ? (
        <section className="section kt-wrap">
          <div className="empty">ยังไม่มีสินค้า — เพิ่มสินค้าชิ้นแรกได้ที่หลังบ้าน</div>
        </section>
      ) : filtering ? (
        <section className="section kt-wrap" aria-live="polite">
          <div className="section-head">
            <h2>{terms.length ? `ผลการค้นหา “${dq.trim()}”` : catMap.get(sub !== "all" ? sub : top)?.name}</h2>
            <span className="count">{results.length} รายการ</span>
          </div>
          {results.length ? (
            <div className="grid">
              {results.map((p) => (
                <ProductCard key={p.id} p={p} category={label(p)} showBadge />
              ))}
            </div>
          ) : (
            <div className="empty">
              ไม่พบสินค้าที่ตรงกับคำค้น ลองใช้คำอื่น หรือดูสินค้าทั้งหมด
              <div>
                <button className="btn ghost sm" onClick={reset}>
                  ดูสินค้าทั้งหมด
                </button>
              </div>
            </div>
          )}
        </section>
      ) : (
        <>
          {featured.length ? (
            <section className="section kt-wrap" id="featured">
              <div className="section-head">
                <h2>Featured</h2>
                <span className="count">สินค้าแนะนำ</span>
              </div>
              <div className="grid featured">
                {featured.map((p) => (
                  <ProductCard key={p.id} p={p} category={label(p)} />
                ))}
              </div>
            </section>
          ) : null}

          <section className="section kt-wrap" id="latest">
            <div className="section-head">
              <h2>New arrivals</h2>
              <span className="count">มาใหม่</span>
            </div>
            <div className="grid">
              {latest.map((p) => (
                <ProductCard key={p.id} p={p} category={label(p)} showBadge />
              ))}
            </div>
          </section>

          <section className="section kt-wrap" id="all">
            <div className="section-head">
              <h2>All products</h2>
              <span className="count">{products.length} รายการ</span>
            </div>
            <div className="grid">
              {products.map((p) => (
                <ProductCard key={p.id} p={p} category={label(p)} showBadge />
              ))}
            </div>
          </section>
        </>
      )}
    </>
  );
}
