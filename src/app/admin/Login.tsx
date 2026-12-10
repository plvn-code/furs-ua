"use client";
import { useState } from "react";

export function Login({ usingDefault }: { usingDefault: boolean }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        window.location.reload();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error || "Не вдалося увійти");
    } catch {
      setError("Немає зʼєднання");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fuadmin fuadmin-login">
      <form className="login-card" onSubmit={submit}>
        <div className="login-mark">FURS_UA</div>
        <p className="login-sub">Панель керування каталогом</p>
        <input
          type="password"
          className="login-input"
          placeholder="Пароль"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoFocus
          autoComplete="current-password"
        />
        <button className="login-btn" disabled={busy || !password}>
          {busy ? "…" : "Увійти"}
        </button>
        {error && <p className="login-err">{error}</p>}
        {usingDefault && (
          <p className="login-hint">
            Пароль не задано — локальний доступ за паролем <code>furs-admin</code>. Для продакшену додайте{" "}
            <code>ADMIN_PASSWORD</code> у <code>.env.local</code>.
          </p>
        )}
      </form>
    </div>
  );
}
