import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProductCard from "@/components/ProductCard";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { getCatalog, getProductBySlug } from "@/lib/data";
import { categoryLabel, formatPrice, isHttpUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

const decode = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProductBySlug(decode((await params).slug));
  if (!p) return { title: "ไม่พบสินค้า" };
  return {
    title: p.name,
    description: p.short_description || p.description?.slice(0, 150) || undefined,
    openGraph: { title: p.name, images: p.image_url ? [p.image_url] : undefined },
  };
}

export default async function ProductPage({ params }: Props) {
  const slug = decode((await params).slug);
  const p = await getProductBySlug(slug);
  if (!p) notFound();

  const { products, categories } = await getCatalog();
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const cat = p.category_id ? catMap.get(p.category_id) : undefined;
  const parent = cat?.parent_id ? catMap.get(cat.parent_id) : undefined;
  const sameFamily = (id: string | null) => {
    if (!id || !cat) return false;
    const c = catMap.get(id);
    return id === cat.id || (!!c && (c.parent_id || c.id) === (cat.parent_id || cat.id));
  };
  const related = products
    .filter((x) => x.id !== p.id)
    .map((x) => ({
      x,
      score:
        (x.category_id === p.category_id ? 3 : sameFamily(x.category_id) ? 2 : 0) +
        x.tags.filter((t) => p.tags.includes(t)).length,
    }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((r) => r.x);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    image: p.image_url || undefined,
    description: p.short_description || p.description || undefined,
    ...(p.price !== null
      ? { offers: { "@type": "Offer", price: p.price, priceCurrency: "THB", url: p.product_url } }
      : {}),
  };

  return (
    <>
      <SiteHeader />
      <main className="kt-wrap">
        <nav className="crumbs" aria-label="breadcrumb">
          <Link href="/">หน้าแรก</Link>
          <span>/</span>
          {parent ? (
            <>
              <span>{parent.name}</span>
              <span>/</span>
            </>
          ) : null}
          {cat ? <span>{cat.name}</span> : <span>สินค้า</span>}
        </nav>

        <article className="detail">
          <div className="detail-img">
            {p.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.image_url} alt={p.name} />
            ) : (
              <span className="card-img" style={{ position: "absolute", inset: 0 }}>
                <span className="ph">KT</span>
              </span>
            )}
          </div>

          <div className="detail-info">
            {cat ? <span className="eyebrow">{categoryLabel(p.category_id, catMap)}</span> : null}
            <h1>{p.name}</h1>
            {p.price !== null ? <div className="detail-price">{formatPrice(p.price)}</div> : null}
            {p.short_description ? <p className="detail-lead">{p.short_description}</p> : null}

            <div className="detail-actions">
              {isHttpUrl(p.product_url) ? (
                <a className="btn" href={p.product_url} target="_blank" rel="noopener noreferrer sponsored">
                  ไปที่ร้านค้า ↗
                </a>
              ) : null}
              {isHttpUrl(p.video_url) ? (
                <a className="btn ghost" href={p.video_url!} target="_blank" rel="noopener noreferrer">
                  ดูคลิปรีวิว ▶
                </a>
              ) : null}
            </div>
            <p className="note">ราคาและโปรโมชันอาจเปลี่ยนแปลง โปรดตรวจสอบที่หน้าร้านก่อนสั่งซื้อ</p>

            {p.highlights.length ? (
              <section className="detail-block">
                <h2>จุดเด่น</h2>
                <ul>
                  {p.highlights.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              </section>
            ) : null}

            {p.description ? (
              <section className="detail-block">
                <h2>รายละเอียด</h2>
                <p>{p.description}</p>
              </section>
            ) : null}

            {p.tags.length ? (
              <section className="detail-block">
                <h2>Tags</h2>
                <div className="tags">
                  {p.tags.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        </article>

        {related.length ? (
          <section className="section">
            <div className="section-head">
              <h2>You may also like</h2>
              <span className="count">สินค้าที่เกี่ยวข้อง</span>
            </div>
            <div className="grid">
              {related.map((r) => (
                <ProductCard key={r.id} p={r} category={categoryLabel(r.category_id, catMap)} />
              ))}
            </div>
          </section>
        ) : null}

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      </main>
      <SiteFooter />
    </>
  );
}
