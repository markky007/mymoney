"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loading, Notice } from "@/components/ui/controls";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "/";
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, next }),
      });
      const result = await response.json();
      if (!result.ok) {
        setError(result.error?.message ?? "เข้าสู่ระบบไม่สำเร็จ");
        return;
      }
      router.replace(result.data?.next ?? "/");
      router.refresh();
    } catch {
      setError("การเชื่อมต่อขัดข้อง กรุณาลองอีกครั้ง");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="login-page">
      <section className="surface settings-form login-card">
        <h1>MyMoney</h1>
        <p>กรอกรหัสผ่านเพื่อเข้าใช้งาน</p>
        <form onSubmit={onSubmit}>
          <label htmlFor="password">
            รหัสผ่าน
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              autoCapitalize="off"
              enterKeyHint="go"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={pending}
            />
          </label>
          {error ? <Notice error>{error}</Notice> : null}
          <div className="actions">
            <button type="submit" className="primary" disabled={pending}>
              {pending ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="bootstrap-loading">
          <Loading layout="form" />
        </main>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
