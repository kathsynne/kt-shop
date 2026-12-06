import Link from "next/link";
import { redirect } from "next/navigation";
import CatMark from "@/components/CatMark";
import SignOutButton from "@/components/admin/SignOutButton";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "หลังบ้าน", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/login");
  const { data: isAdmin } = await supabase.rpc("is_admin");

  return (
    <div className="admin">
      <header className="admin-bar">
        <div className="kt-wrap">
          <Link href="/admin" className="logo">
            <CatMark size={26} />
            <span className="logo-word" style={{ fontSize: 28 }}>KT</span>
            <span className="muted" style={{ fontSize: 13 }}>หลังบ้าน</span>
          </Link>
          <nav className="admin-nav">
            <Link href="/admin">ภาพรวม</Link>
            <Link href="/admin/products/new">+ เพิ่มสินค้า</Link>
            <Link href="/admin/categories">หมวดหมู่</Link>
            <a href="/" target="_blank" rel="noopener">ดูหน้าร้าน ↗</a>
            <SignOutButton />
          </nav>
        </div>
      </header>
      <main className="admin-main kt-wrap">
        {isAdmin ? (
          children
        ) : (
          <div className="panel">
            <h1>บัญชีนี้ยังไม่มีสิทธิ์แอดมิน</h1>
            <p>
              เข้าสู่ระบบแล้ว ({String(claims.claims.email ?? "")}) แต่บัญชีนี้ยังไม่อยู่ในรายชื่อแอดมิน
              ให้รันคำสั่งในขั้นตอน “ตั้งตัวเองเป็นแอดมิน” ในคู่มือ README ใน Supabase SQL Editor แล้วรีเฟรชหน้านี้
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
