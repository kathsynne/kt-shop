"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import CatMark from "@/components/CatMark";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const { error } = await createClient().auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) {
      const m = error.message.toLowerCase();
      setErr(
        m.includes("not confirmed")
          ? "บัญชีนี้ยังไม่ได้ยืนยันอีเมล — ใน Supabase ให้ลบผู้ใช้แล้วสร้างใหม่โดยติ๊ก Auto Confirm User"
          : m.includes("invalid login")
            ? "อีเมลหรือรหัสผ่านไม่ถูกต้อง"
            : m.includes("api key") || m.includes("fetch")
              ? "เชื่อมต่อ Supabase ไม่ได้ — เช็กค่า NEXT_PUBLIC_SUPABASE_ANON_KEY ใน Vercel"
              : "เข้าสู่ระบบไม่สำเร็จ: " + error.message,
      );
      return;
    }
    router.replace("/admin");
    router.refresh();
  }

  return (
    <main className="login-wrap">
      <form className="panel login" onSubmit={submit}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
          <CatMark size={34} />
          <span className="logo-word">KT</span>
        </div>
        <h1 className="serif" style={{ fontSize: 30, margin: "8px 0 20px" }}>
          Admin
        </h1>
        {err ? <div className="msg err">{err}</div> : null}
        <div className="form-grid">
          <div className="field">
            <label htmlFor="email">อีเมล</label>
            <input id="email" className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="pw">รหัสผ่าน</label>
            <input id="pw" className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <button className="btn" disabled={busy}>
            {busy ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ"}
          </button>
        </div>
      </form>
    </main>
  );
}
