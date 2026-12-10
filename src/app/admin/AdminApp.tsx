"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Status = "in" | "one" | "order";
type Override = { price?: string | null; was?: string | null; status?: Status; isNew?: boolean; hidden?: boolean; weight?: number; name?: string; lead?: string };
type Base = { name: string; lead: string; price: string | null; was: string | null; status: Status; isNew: boolean };
type Row = { slug: string; category: string; photo: string | null; base: Base; override: Override };
type Draft = { name: string; lead: string; price: string; was: string; status: Status; isNew: boolean; hidden: boolean; weight: number };

const STATUS_LABEL: Record<Status, string> = { in: "В наявності", one: "Єдиний екземпляр", order: "Під замовлення" };
const STATUSES: Status[] = ["in", "one", "order"];
const img = (id: string) => `/images/p/${id}.webp`;

function draftFrom(base: Base, o: Override): Draft {
  return {
    name: o.name ?? base.name,
    lead: o.lead ?? base.lead,
    price: o.price !== undefined ? o.price ?? "" : base.price ?? "",
    was: o.was !== undefined ? o.was ?? "" : base.was ?? "",
    status: o.status ?? base.status,
    isNew: o.isNew ?? base.isNew,
    hidden: o.hidden ?? false,
    weight: o.weight ?? 0,
  };
}

/** Sparse override = only the fields that differ from the base (mirrors the server's sanitize). */
function sparse(base: Base, d: Draft): Override {
  const e: Override = {};
  const price = d.price.trim() === "" ? null : d.price.trim();
  if (price !== base.price) e.price = price;
  const was = d.was.trim() === "" ? null : d.was.trim();
  if (was !== base.was) e.was = was;
  if (d.status !== base.status) e.status = d.status;
  if (d.isNew !== base.isNew) e.isNew = d.isNew;
  if (d.hidden) e.hidden = true;
  if (d.weight !== 0) e.weight = d.weight;
  const name = d.name.trim();
  if (name && name !== base.name) e.name = name;
  const lead = d.lead.trim();
  if (lead && lead !== base.lead) e.lead = lead;
  return e;
}

const stable = (o: Record<string, Override>) =>
  JSON.stringify(
    Object.keys(o)
      .sort()
      .map((k) => [k, o[k]]),
  );

export function AdminApp({ rows, cats, readOnly, usingDefault }: { rows: Row[]; cats: { id: string; name: string }[]; readOnly: boolean; usingDefault: boolean }) {
  const catName = useMemo(() => Object.fromEntries(cats.map((c) => [c.id, c.name])), [cats]);
  const bases = useMemo(() => Object.fromEntries(rows.map((r) => [r.slug, r.base])), [rows]);

  const [draft, setDraft] = useState<Record<string, Draft>>(() => Object.fromEntries(rows.map((r) => [r.slug, draftFrom(r.base, r.override)])));
  const savedRef = useRef<string>(stable(Object.fromEntries(rows.map((r) => [r.slug, r.override]).filter(([, o]) => Object.keys(o as Override).length))));

  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [statusF, setStatusF] = useState("");
  const [view, setView] = useState<"all" | "edited" | "hidden" | "noprice">("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; kind: "ok" | "err" } | null>(null);
  const [busy, setBusy] = useState(false);
  const [showDeploy, setShowDeploy] = useState(false);

  const overridesAll = useMemo(() => {
    const out: Record<string, Override> = {};
    for (const r of rows) {
      const e = sparse(r.base, draft[r.slug]);
      if (Object.keys(e).length) out[r.slug] = e;
    }
    return out;
  }, [rows, draft]);

  const dirty = stable(overridesAll) !== savedRef.current;
  const editedSet = useMemo(() => new Set(Object.keys(overridesAll)), [overridesAll]);

  const stats = useMemo(() => {
    let hidden = 0,
      withPrice = 0,
      isNew = 0;
    for (const r of rows) {
      const d = draft[r.slug];
      if (d.hidden) hidden++;
      if (d.price.trim()) withPrice++;
      if (d.isNew) isNew++;
    }
    return { total: rows.length, visible: rows.length - hidden, hidden, withPrice, noPrice: rows.length - withPrice, isNew, edited: editedSet.size };
  }, [rows, draft, editedSet]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return rows.filter((r) => {
      const d = draft[r.slug];
      if (cat && r.category !== cat) return false;
      if (statusF && d.status !== statusF) return false;
      if (view === "edited" && !editedSet.has(r.slug)) return false;
      if (view === "hidden" && !d.hidden) return false;
      if (view === "noprice" && d.price.trim()) return false;
      if (s && !(`${d.name} ${r.slug} ${catName[r.category] ?? ""}`.toLowerCase().includes(s))) return false;
      return true;
    });
  }, [rows, draft, q, cat, statusF, view, editedSet, catName]);

  const set = useCallback((slug: string, patch: Partial<Draft>) => setDraft((d) => ({ ...d, [slug]: { ...d[slug], ...patch } })), []);
  const revert = useCallback((slug: string) => setDraft((d) => ({ ...d, [slug]: draftFrom(bases[slug], {}) })), [bases]);

  const flash = (msg: string, kind: "ok" | "err" = "ok") => {
    setToast({ msg, kind });
    setTimeout(() => setToast(null), 2600);
  };

  const save = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/overrides", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ overrides: overridesAll }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; readOnly?: boolean; error?: string };
      if (data.ok) {
        savedRef.current = stable(overridesAll);
        flash(`Збережено · ${Object.keys(overridesAll).length} правок`);
      } else if (data.readOnly) {
        setShowDeploy(true);
      } else {
        flash(data.error || "Помилка збереження", "err");
      }
    } catch {
      flash("Немає зʼєднання", "err");
    } finally {
      setBusy(false);
    }
  }, [busy, overridesAll]);

  // Ctrl/Cmd+S to save
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (dirty && !readOnly) save();
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [dirty, readOnly, save]);

  // warn before leaving with unsaved changes
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    window.location.reload();
  }

  function download() {
    const blob = new Blob([JSON.stringify(overridesAll, null, 2) + "\n"], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "overrides.json";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="fuadmin">
      <header className="a-top">
        <div className="a-top-l">
          <span className="a-mark">FURS_UA</span>
          <span className="a-sub">Каталог · {stats.total} моделей</span>
        </div>
        <div className="a-top-r">
          {dirty ? <span className="a-dirty">● Незбережено</span> : <span className="a-clean">Збережено</span>}
          <button className="a-btn a-btn-primary" onClick={save} disabled={!dirty || busy || readOnly} title={readOnly ? "Прод лише для читання" : "Ctrl+S"}>
            {busy ? "Зберігаю…" : "Зберегти"}
          </button>
          <button className="a-btn" onClick={logout}>
            Вийти
          </button>
        </div>
      </header>

      {readOnly && (
        <div className="a-banner">
          Прод доступний лише для читання. Правте локально (<code>npm run dev</code>), збережіть, закомітьте <code>src/data/overrides.json</code> і задеплойте. Тут
          можна <button className="a-link" onClick={download}>завантажити overrides.json</button>.
        </div>
      )}
      {usingDefault && !readOnly && (
        <div className="a-banner a-banner-soft">
          Пароль за замовчуванням. Для безпеки задайте <code>ADMIN_PASSWORD</code> у <code>.env.local</code>.
        </div>
      )}

      <div className="a-stats">
        <Stat n={stats.visible} label="на сайті" />
        <Stat n={stats.hidden} label="приховано" />
        <Stat n={stats.withPrice} label="з ціною" />
        <Stat n={stats.noPrice} label="без ціни" />
        <Stat n={stats.isNew} label="новинки" />
        <Stat n={stats.edited} label="змінено" accent />
      </div>

      <div className="a-tools">
        <input className="a-search" placeholder="Пошук за назвою або артикулом…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="a-select" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">Всі категорії</option>
          {cats.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select className="a-select" value={statusF} onChange={(e) => setStatusF(e.target.value)}>
          <option value="">Будь-який статус</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <div className="a-segs">
          {(["all", "edited", "hidden", "noprice"] as const).map((v) => (
            <button key={v} className={`a-seg ${view === v ? "on" : ""}`} onClick={() => setView(v)}>
              {v === "all" ? "Усі" : v === "edited" ? "Змінені" : v === "hidden" ? "Приховані" : "Без ціни"}
            </button>
          ))}
        </div>
        <span className="a-count">{filtered.length}</span>
      </div>

      <div className="a-head">
        <span />
        <span>Модель</span>
        <span>Статус</span>
        <span>Ціна</span>
        <span>Стара</span>
        <span className="a-ctr">Нова</span>
        <span className="a-ctr">На сайті</span>
        <span className="a-ctr">Порядок</span>
        <span />
      </div>

      <div className="a-rows">
        {filtered.map((r) => {
          const d = draft[r.slug];
          const edited = editedSet.has(r.slug);
          const open = expanded === r.slug;
          return (
            <div key={r.slug} className={`a-row ${edited ? "is-edited" : ""} ${d.hidden ? "is-hidden" : ""}`}>
              <div className="a-main">
                <div className="a-thumb">
                  {r.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element -- tiny admin thumbnail, no optimization needed
                    <img src={img(r.photo)} alt="" loading="lazy" />
                  ) : (
                    <span className="a-noimg">—</span>
                  )}
                </div>
                <div className="a-name">
                  <input className="a-name-in" value={d.name} onChange={(e) => set(r.slug, { name: e.target.value })} />
                  <span className="a-meta">
                    {catName[r.category] ?? r.category} · <code>{r.slug}</code>
                  </span>
                </div>
                <div className="a-status">
                  <select value={d.status} onChange={(e) => set(r.slug, { status: e.target.value as Status })} data-s={d.status}>
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABEL[s]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="a-price">
                  <input className="a-in" value={d.price} placeholder="за запитом" onChange={(e) => set(r.slug, { price: e.target.value })} />
                </div>
                <div className="a-was">
                  <input className="a-in" value={d.was} placeholder="—" onChange={(e) => set(r.slug, { was: e.target.value })} />
                </div>
                <div className="a-ctr">
                  <Toggle on={d.isNew} onClick={() => set(r.slug, { isNew: !d.isNew })} />
                </div>
                <div className="a-ctr">
                  <Toggle on={!d.hidden} onClick={() => set(r.slug, { hidden: !d.hidden })} kind="eye" />
                </div>
                <div className="a-ctr">
                  <input className="a-weight" type="number" value={d.weight} onChange={(e) => set(r.slug, { weight: Math.round(Number(e.target.value) || 0) })} />
                </div>
                <div className="a-actions">
                  <button className="a-ico" title="Опис і скидання" onClick={() => setExpanded(open ? null : r.slug)} aria-expanded={open}>
                    {open ? "▾" : "▸"}
                  </button>
                </div>
              </div>
              {open && (
                <div className="a-expand">
                  <label className="a-lbl">Короткий опис (lead)</label>
                  <textarea className="a-area" rows={3} value={d.lead} onChange={(e) => set(r.slug, { lead: e.target.value })} />
                  <div className="a-expand-foot">
                    <a className="a-link" href={`/product/${r.slug}`} target="_blank" rel="noreferrer">
                      Відкрити на сайті ↗
                    </a>
                    {edited && (
                      <button className="a-link a-danger" onClick={() => revert(r.slug)}>
                        Скинути правки цієї моделі
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {filtered.length === 0 && <div className="a-empty">Нічого не знайдено</div>}
      </div>

      {toast && <div className={`a-toast ${toast.kind}`}>{toast.msg}</div>}

      {showDeploy && (
        <div className="a-modal-bg" onClick={() => setShowDeploy(false)}>
          <div className="a-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Публікація змін</h3>
            <p>Продакшн на Vercel доступний лише для читання. Щоб опублікувати правки:</p>
            <ol>
              <li>Завантажте файл і покладіть його в <code>src/data/overrides.json</code>, або правте локально через <code>npm run dev</code>.</li>
              <li>Закомітьте: <code>git add src/data/overrides.json &amp;&amp; git commit -m &quot;catalog overrides&quot;</code></li>
              <li>Задеплойте (CLI): <code>vercel --global-config ~/.vercel-crm deploy --prod --yes</code></li>
            </ol>
            <div className="a-modal-foot">
              <button className="a-btn a-btn-primary" onClick={download}>Завантажити overrides.json</button>
              <button className="a-btn" onClick={() => setShowDeploy(false)}>Закрити</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({ n, label, accent }: { n: number; label: string; accent?: boolean }) {
  return (
    <div className={`a-stat ${accent ? "accent" : ""}`}>
      <span className="a-stat-n">{n}</span>
      <span className="a-stat-l">{label}</span>
    </div>
  );
}

function Toggle({ on, onClick, kind }: { on: boolean; onClick: () => void; kind?: "eye" }) {
  return (
    <button className={`a-toggle ${on ? "on" : ""}`} onClick={onClick} role="switch" aria-checked={on} type="button">
      <span className="a-toggle-dot" />
      {kind === "eye" && <span className="a-toggle-txt">{on ? "показ" : "сховано"}</span>}
    </button>
  );
}
