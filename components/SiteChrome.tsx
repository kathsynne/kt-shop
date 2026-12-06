import Link from "next/link";
import CatMark from "./CatMark";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="kt-wrap">
        <Link href="/" className="logo" aria-label="KT หน้าแรก">
          <CatMark size={30} />
          <span className="logo-word">KT</span>
        </Link>
        <nav className="nav" aria-label="เมนูหลัก">
          <Link href="/#featured">แนะนำ</Link>
          <Link href="/#all">สินค้าทั้งหมด</Link>
          <Link href="/#about">เกี่ยวกับ</Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const year = new Date().getFullYear();
  const contacts = [
    { label: "Shopee", url: process.env.NEXT_PUBLIC_SHOPEE_URL },
    { label: "TikTok", url: process.env.NEXT_PUBLIC_TIKTOK_URL },
    { label: "Instagram", url: process.env.NEXT_PUBLIC_INSTAGRAM_URL },
    { label: "Facebook", url: process.env.NEXT_PUBLIC_FACEBOOK_URL },
  ].filter((c) => c.url);
  return (
    <footer className="site-footer" id="about">
      <div className="kt-wrap">
        <div>
          <h3>About</h3>
          <p>
            KT คือคลังของที่ซื้อมาใช้เองจริง คัดมาเฉพาะชิ้นที่อยากบอกต่อ ค้นหาง่าย
            แล้วกดไปซื้อที่ร้านต้นทางได้ทันที
          </p>
        </div>
        <div>
          <h3>Explore</h3>
          <Link href="/#featured">สินค้าแนะนำ</Link>
          <Link href="/#latest">มาใหม่</Link>
          <Link href="/#all">สินค้าทั้งหมด</Link>
        </div>
        <div>
          <h3>Follow</h3>
          {contacts.length ? (
            contacts.map((c) => (
              <a key={c.label} href={c.url} target="_blank" rel="noopener noreferrer">
                {c.label} ↗
              </a>
            ))
          ) : (
            <p className="muted">เร็วๆ นี้</p>
          )}
        </div>
        <div className="fine">
          © {year} KT · ราคาและโปรโมชันเป็นไปตามร้านค้าต้นทาง
        </div>
      </div>
    </footer>
  );
}
