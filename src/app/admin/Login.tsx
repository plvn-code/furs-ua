"use client";
import { useState } from "react";

export function Login({ usingDefault }: { usingDefault: boolean }) {
  const [username, setUsername] = useState("");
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
        body: JSON.stringify({ username, password }),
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
          type="text"
          className="login-input"
          placeholder="Логін"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoFocus
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
        />
        <input
          type="password"
          className="login-input"
          placeholder="Пароль"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
        />
        <button className="login-btn" disabled={busy || !username || !password}>
          {busy ? "…" : "Увійти"}
        </button>
        {error && <p className="login-err">{error}</p>}
        {usingDefault && (
          <p className="login-hint">
            Локальний доступ: <code>furs</code> / <code>furs-admin</code>. Для продакшену задайте <code>ADMIN_USER</code> і{" "}
            <code>ADMIN_PASSWORD</code>.
          </p>
        )}
      </form>
    </div>
  );
}
