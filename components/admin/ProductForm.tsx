"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BUCKET, categoryOptions, removeImage } from "@/lib/admin-data";
import { createClient } from "@/lib/supabase/client";
import { PRODUCT_COLUMNS, type Category, type Product } from "@/lib/types";
import { isHttpUrl, slugify, splitList } from "@/lib/utils";

type Form = {
  name: string;
  slug: string;
  category_id: string;
  short_description: string;
  description: string;
  highlights: string;
  price: string;
  product_url: string;
  video_url: string;
  tags: string;
  keywords: string;
  is_featured: boolean;
  is_published: boolean;
  sort_order: string;
  image_url: string | null;
  image_path: string | null;
};

const empty: Form = {
  name: "",
  slug: "",
  category_id: "",
  short_description: "",
  description: "",
  highlights: "",
  price: "",
  product_url: "",
  video_url: "",
  tags: "",
  keywords: "",
  is_featured: false,
  is_published: true,
  sort_order: "0",
  image_url: null,
  image_path: null,
};

const toForm = (p: Product): Form => ({
  name: p.name,
  slug: p.slug,
  category_id: p.category_id || "",
  short_description: p.short_description || "",
  description: p.description || "",
  highlights: (p.highlights || []).join("\n"),
  price: p.price === null ? "" : String(p.price),
  product_url: p.product_url,
  video_url: p.video_url || "",
  tags: (p.tags || []).join(", "),
  keywords: p.keywords || "",
  is_featured: p.is_featured,
  is_published: p.is_published,
  sort_order: String(p.sort_order ?? 0),
  image_url: p.image_url,
  image_path: p.image_path,
});

export default function ProductForm({ id }: { id?: string }) {
  const router = useRouter();
  const db = createClient();
  const [f, setF] = useState<Form>(empty);
  const [slugTouched, setSlugTouched] = useState(Boolean(id));
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(Boolean(id));
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState("");
  const [oldImagePath, setOldImagePath] = useState<string | null>(null);

  useEffect(() => {
    db.from("categories")
      .select("id,name,slug,parent_id,sort_order")
      .order("sort_order")
      .order("name")
      .then(({ data }) => setCategories((data || []) as Category[]));
    if (id) {
      db.from("products")
        .select(PRODUCT_COLUMNS)
        .eq("id", id)
        .maybeSingle()
        .then(({ data, error }) => {
          if (error || !data) setErr("ไม่พบสินค้านี้");
          else {
            setF(toForm(data as Product));
            setOldImagePath((data as Product).image_path);
          }
          setLoading(false);
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }));

  async function upload(file: File) {
    if (!file.type.startsWith("image/")) return setErr("ไฟล์ต้องเป็นรูปภาพ");
    if (file.size > 5 * 1024 * 1024) return setErr("รูปใหญ่เกิน 5MB ลองย่อรูปก่อน");
    setErr("");
    setUploading(true);
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `${new Date().getFullYear()}/${crypto.randomUUID()}.${ext}`;
    const { error } = await db.storage.from(BUCKET).upload(path, file, { cacheControl: "31536000", upsert: false });
    setUploading(false);
    if (error) return setErr("อัปโหลดรูปไม่สำเร็จ: " + error.message);
    // ถ้าเปลี่ยนรูปซ้ำก่อนบันทึก ลบรูปที่เพิ่งอัปไปก่อนหน้า (ไม่ใช่รูปเดิมที่บันทึกไว้)
    if (f.image_path && f.image_path !== oldImagePath) await removeImage(f.image_path);
    const url = db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
    setF((x) => ({ ...x, image_url: url, image_path: path }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    const name = f.name.trim();
    if (!name) return setErr("กรุณาใส่ชื่อสินค้า");
    const url = f.product_url.trim();
    if (!isHttpUrl(url)) return setErr("ลิงก์สินค้าต้องขึ้นต้นด้วย https://");
    const video = f.video_url.trim();
    if (video && !isHttpUrl(video)) return setErr("ลิงก์คลิปรีวิวต้องขึ้นต้นด้วย https://");
    const price = f.price.trim() === "" ? null : Number(f.price.replace(/[,฿\s]/g, ""));
    if (price !== null && (Number.isNaN(price) || price < 0)) return setErr("ราคาต้องเป็นตัวเลข");

    const row = {
      name,
      slug: slugify(f.slug.trim() || name),
      category_id: f.category_id || null,
      short_description: f.short_description.trim() || null,
      description: f.description.trim() || null,
      highlights: f.highlights.split("\n").map((s) => s.trim()).filter(Boolean),
      price,
      product_url: url,
      video_url: video || null,
      tags: Array.from(new Set(splitList(f.tags).map((t) => t.toLowerCase()))),
      keywords: f.keywords.trim() || null,
      is_featured: f.is_featured,
      is_published: f.is_published,
      sort_order: parseInt(f.sort_order, 10) || 0,
      image_url: f.image_url,
      image_path: f.image_path,
    };

    setBusy(true);
    let error = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      const res = id
        ? await db.from("products").update(row).eq("id", id)
        : await db.from("products").insert(row);
      error = res.error;
      if (error?.code === "23505") {
        row.slug = `${slugify(f.slug.trim() || name)}-${Math.random().toString(36).slice(2, 6)}`;
        continue;
      }
      break;
    }
    setBusy(false);
    if (error) return setErr("บันทึกไม่สำเร็จ: " + error.message);
    if (id && oldImagePath && oldImagePath !== f.image_path) await removeImage(oldImagePath);
    router.push("/admin");
    router.refresh();
  }

  if (loading) return <p className="muted">กำลังโหลด…</p>;

  return (
    <form onSubmit={save}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
        <h1 style={{ margin: 0 }}>{id ? "แก้ไขสินค้า" : "เพิ่มสินค้า"}</h1>
        <div style={{ display: "flex", gap: 8 }}>
          <Link href="/admin" className="btn ghost sm">
            ยกเลิก
          </Link>
          <button className="btn sm" disabled={busy || uploading}>
            {busy ? "กำลังบันทึก…" : "บันทึก"}
          </button>
        </div>
      </div>
      {err ? <div className="msg err">{err}</div> : null}

      <div className="form-grid" style={{ gap: 18 }}>
        <div className="panel form-grid">
          <div className="field">
            <label htmlFor="name">ชื่อสินค้า *</label>
            <input
              id="name"
              className="input"
              required
              value={f.name}
              onChange={(e) => {
                set("name", e.target.value);
                if (!slugTouched) set("slug", slugify(e.target.value));
              }}
            />
          </div>
          <div className="field">
            <label htmlFor="url">ลิงก์สินค้า (Affiliate / Shopee) *</label>
            <input id="url" className="input" type="url" required inputMode="url" placeholder="https://s.shopee.co.th/..." value={f.product_url} onChange={(e) => set("product_url", e.target.value)} />
          </div>
          <div className="field">
            <label>รูปสินค้า</label>
            <div className="img-drop">
              <div className="preview">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {f.image_url ? <img src={f.image_url} alt="" /> : uploading ? "กำลังอัปโหลด…" : "ยังไม่มีรูป"}
              </div>
              <div className="form-grid" style={{ gap: 8 }}>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) upload(file);
                    e.target.value = "";
                  }}
                />
                <span className="hint">JPG, PNG หรือ WebP ไม่เกิน 5MB · แนะนำรูปแนวตั้ง 4:5</span>
                {f.image_url ? (
                  <button type="button" className="btn danger sm" style={{ justifySelf: "start" }} onClick={() => setF((x) => ({ ...x, image_url: null, image_path: null }))}>
                    เอารูปออก
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        <div className="panel form-grid two">
          <div className="field">
            <label htmlFor="cat">หมวดหมู่</label>
            <select id="cat" className="select" value={f.category_id} onChange={(e) => set("category_id", e.target.value)}>
              <option value="">— ไม่ระบุ —</option>
              {categoryOptions(categories).map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="price">ราคา (ไม่บังคับ)</label>
            <input id="price" className="input" inputMode="decimal" placeholder="เช่น 299" value={f.price} onChange={(e) => set("price", e.target.value)} />
          </div>
          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label htmlFor="short">คำอธิบายสั้น (โชว์บนการ์ด)</label>
            <input id="short" className="input" maxLength={160} value={f.short_description} onChange={(e) => set("short_description", e.target.value)} />
          </div>
          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label htmlFor="hl">จุดเด่น (บรรทัดละ 1 ข้อ)</label>
            <textarea id="hl" className="textarea" style={{ minHeight: 90 }} value={f.highlights} onChange={(e) => set("highlights", e.target.value)} />
          </div>
          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label htmlFor="desc">รายละเอียด / รีวิว</label>
            <textarea id="desc" className="textarea" value={f.description} onChange={(e) => set("description", e.target.value)} />
          </div>
          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label htmlFor="video">ลิงก์คลิปรีวิว (ไม่บังคับ)</label>
            <input id="video" className="input" type="url" inputMode="url" placeholder="https://www.tiktok.com/..." value={f.video_url} onChange={(e) => set("video_url", e.target.value)} />
          </div>
        </div>

        <div className="panel form-grid two">
          <div className="field">
            <label htmlFor="tags">Tags</label>
            <input id="tags" className="input" placeholder="gym, workout, non-slip" value={f.tags} onChange={(e) => set("tags", e.target.value)} />
            <span className="hint">คั่นด้วยจุลภาค (,)</span>
          </div>
          <div className="field">
            <label htmlFor="kw">คำค้นเพิ่มเติม</label>
            <input id="kw" className="input" placeholder="ถุงมือ ยกเวท glove" value={f.keywords} onChange={(e) => set("keywords", e.target.value)} />
            <span className="hint">คำที่ลูกค้าอาจพิมพ์หา ทั้งไทยและอังกฤษ</span>
          </div>
          <div className="field">
            <label htmlFor="slug">Slug (ท้ายลิงก์หน้าสินค้า)</label>
            <input
              id="slug"
              className="input"
              value={f.slug}
              onChange={(e) => {
                setSlugTouched(true);
                set("slug", e.target.value);
              }}
            />
            <span className="hint">ปล่อยไว้ได้ ระบบตั้งให้จากชื่อสินค้า</span>
          </div>
          <div className="field">
            <label htmlFor="order">ลำดับการแสดง</label>
            <input id="order" className="input" inputMode="numeric" value={f.sort_order} onChange={(e) => set("sort_order", e.target.value)} />
            <span className="hint">เลขน้อยขึ้นก่อน (0 = ปกติ)</span>
          </div>
          <label className="check">
            <input type="checkbox" checked={f.is_published} onChange={(e) => set("is_published", e.target.checked)} />
            เผยแพร่บนหน้าร้าน
          </label>
          <label className="check">
            <input type="checkbox" checked={f.is_featured} onChange={(e) => set("is_featured", e.target.checked)} />
            ตั้งเป็นสินค้าแนะนำ
          </label>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button className="btn" disabled={busy || uploading}>
            {busy ? "กำลังบันทึก…" : "บันทึกสินค้า"}
          </button>
        </div>
      </div>
    </form>
  );
}
