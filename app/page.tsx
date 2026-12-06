import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import Storefront from "@/components/Storefront";
import { getCatalog } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { products, categories, error } = await getCatalog();
  return (
    <>
      <SiteHeader />
      <main>
        {error ? (
          <div className="kt-wrap" style={{ paddingTop: 24 }}>
            <div className="msg err">
              {error === "missing-env"
                ? "ยังไม่ได้เชื่อมฐานข้อมูล: ตั้งค่า NEXT_PUBLIC_SUPABASE_URL และ NEXT_PUBLIC_SUPABASE_ANON_KEY ตามคู่มือ README"
                : "โหลดสินค้าไม่สำเร็จ ลองรีเฟรชอีกครั้ง"}
            </div>
          </div>
        ) : null}
        <Storefront products={products} categories={categories} />
      </main>
      <SiteFooter />
    </>
  );
}
