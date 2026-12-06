import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="kt-wrap">
        <div className="empty" style={{ padding: "96px 0" }}>
          <p className="serif" style={{ fontSize: 40, color: "var(--ink)", margin: 0 }}>
            Not found
          </p>
          <p>ไม่พบหน้านี้ หรือสินค้าอาจถูกซ่อนไปแล้ว</p>
          <Link href="/" className="btn ghost sm">
            กลับหน้าแรก
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
