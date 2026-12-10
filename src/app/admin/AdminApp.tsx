"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Status = "in" | "one" | "order";
type ColorOverride = { name: string; hex: string };
type Override = {
  price?: string | null;
  was?: string | null;
  status?: Status;
  isNew?: boolean;
  hidden?: boolean;
  weight?: number;
  name?: string;
  lead?: string;
  sizes?: string[];
  details?: string[];
  colors?: ColorOverride[];
};
type BaseColor = { name: string; hex: string; photo: string | null };
type Base = { name: string; lead: string; price: string | null; was: string | null; status: Status; isNew: boolean; sizes: string[]; details: string[]; colors: BaseColor[] };
type Row = { slug: string; category: string; photo: string | null; base: Base; override: Override };
type DraftColor = { name: string; hex: string; photo: string | null };
type Draft = {
  name: string;
  lead: string;
  price: string;
  was: string;
  status: Status;
  isNew: boolean;
  hidden: boolean;
  weight: number;
  sizes: string[];
  details: string[];
  colors: DraftColor[];
};

const STATUS_LABEL: Record<Status, string> = { in: "В наявності", one: "Єдиний екземпляр", order: "Під замовлення" };
const STATUSES: Status[] = ["in", "one", "order"];
const img = (id: string) => `/images/p/${id}.webp`;
const eq = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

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
    sizes: o.sizes ?? base.sizes,
    details: o.details ?? base.details,
    colors: base.colors.map((c, i) => ({ name: o.colors?.[i]?.name ?? c.name, hex: o.colors?.[i]?.hex ?? c.hex, photo: c.photo })),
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
  const sizes = d.sizes.map((s) => s.trim()).filter(Boolean);
  if (!eq(sizes, base.sizes)) e.sizes = sizes;
  const details = d.details.map((s) => s.trim()).filter(Boolean);
  if (details.length && !eq(details, base.details)) e.details = details;
  const colors = d.colors.map((c) => ({ name: c.name.trim() || "—", hex: c.hex }));
  const baseColors = base.colors.map((c) => ({ name: c.name, hex: c.hex }));
  if (!eq(colors, baseColors)) e.colors = colors;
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
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [active, setActive] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; kind: "ok" | "err" } | null>(null);
  const [busy, setBusy] = useState(false);
  const [showDeploy, setShowDeploy] = useState(false);
  const [dark, setDark] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = localStorage.getItem("fu_admin_theme");
    setDark(t ? t === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches);
  }, []);
  const toggleTheme = () => setDark((v) => (localStorage.setItem("fu_admin_theme", v ? "light" : "dark"), !v));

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
    const list = rows.filter((r) => {
      const d = draft[r.slug];
      if (cat && r.category !== cat) return false;
      if (statusF && d.status !== statusF) return false;
      if (view === "edited" && !editedSet.has(r.slug)) return false;
      if (view === "hidden" && !d.hidden) return false;
      if (view === "noprice" && d.price.trim()) return false;
      if (s && !`${d.name} ${r.slug} ${catName[r.category] ?? ""}`.toLowerCase().includes(s)) return false;
      return true;
    });
    return list.sort((a, b) => (draft[b.slug].weight ?? 0) - (draft[a.slug].weight ?? 0) || Number(draft[b.slug].isNew) - Number(draft[a.slug].isNew));
  }, [rows, draft, q, cat, statusF, view, editedSet, catName]);

  const set = useCallback((slug: string, patch: Partial<Draft>) => setDraft((d) => ({ ...d, [slug]: { ...d[slug], ...patch } })), []);
  const revert = useCallback((slug: string) => setDraft((d) => ({ ...d, [slug]: draftFrom(bases[slug], {}) })), [bases]);

  const flash = (msg: string, kind: "ok" | "err" = "ok") => {
    setToast({ msg, kind });
    setTimeout(() => setToast(null), 2600);
  };

  const maxWeight = useMemo(() => rows.reduce((m, r) => Math.max(m, draft[r.slug].weight ?? 0), 0), [rows, draft]);
  const pinTop = (slug: string) => set(slug, { weight: maxWeight + 1 });
  const bumpWeight = (slug: string, by: number) => set(slug, { weight: Math.max(-999, Math.min(999, (draft[slug].weight ?? 0) + by)) });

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

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (dirty && !readOnly) save();
      }
      if (e.key === "Escape") setActive(null);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [dirty, readOnly, save]);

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
    if (dirty && !confirm("Є незбережені правки. Вийти без збереження?")) return;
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

  function importFile(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Record<string, Override>;
        setDraft((d) => {
          const next = { ...d };
          for (const [slug, o] of Object.entries(parsed)) {
            if (next[slug] && o && typeof o === "object") next[slug] = draftFrom(bases[slug], o);
          }
          return next;
        });
        flash("Імпортовано — не забудьте зберегти");
      } catch {
        flash("Невірний файл", "err");
      }
    };
    reader.readAsText(file);
  }

  // bulk ops
  const bulk = (patch: Partial<Draft> | ((d: Draft) => Partial<Draft>)) =>
    setDraft((d) => {
      const next = { ...d };
      for (const slug of sel) next[slug] = { ...next[slug], ...(typeof patch === "function" ? patch(next[slug]) : patch) };
      return next;
    });
  const toggleSel = (slug: string) => setSel((s) => (s.has(slug) ? (s.delete(slug), new Set(s)) : new Set(s).add(slug)));
  const allFilteredSelected = filtered.length > 0 && filtered.every((r) => sel.has(r.slug));
  const selectAll = () => setSel(allFilteredSelected ? new Set() : new Set(filtered.map((r) => r.slug)));

  const activeRow = active ? rows.find((r) => r.slug === active) ?? null : null;

  return (
    <div className={`fuadmin ${dark ? "dark" : ""}`}>
      <header className="a-top">
        <div className="a-top-l">
          <span className="a-mark">FURS_UA</span>
          <span className="a-sub">Каталог · {stats.total} моделей</span>
        </div>
        <div className="a-top-r">
          {dirty ? <span className="a-dirty">● Незбережено</span> : <span className="a-clean">Збережено</span>}
          <button className="a-ico-btn" onClick={toggleTheme} title="Тема">
            {dark ? "☀" : "☾"}
          </button>
          <button className="a-ico-btn" onClick={() => importRef.current?.click()} title="Імпорт overrides.json">
            ↑ json
          </button>
          <input ref={importRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])} />
          <button className="a-ico-btn" onClick={download} title="Експорт overrides.json">
            ↓ json
          </button>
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
          Пароль за замовчуванням. Для безпеки задайте <code>ADMIN_USER</code> і <code>ADMIN_PASSWORD</code> у <code>.env.local</code>.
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
        <span>
          <input type="checkbox" checked={allFilteredSelected} onChange={selectAll} aria-label="Вибрати всі" />
        </span>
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
          return (
            <div key={r.slug} className={`a-row ${edited ? "is-edited" : ""} ${d.hidden ? "is-hidden" : ""} ${sel.has(r.slug) ? "is-sel" : ""}`}>
              <div className="a-main">
                <label className="a-check">
                  <input type="checkbox" checked={sel.has(r.slug)} onChange={() => toggleSel(r.slug)} />
                </label>
                <button className="a-idblock" onClick={() => setActive(r.slug)} title="Редагувати модель">
                  <span className="a-thumb">
                    {r.photo ? (
                      // eslint-disable-next-line @next/next/no-img-element -- tiny admin thumbnail
                      <img src={img(r.photo)} alt="" loading="lazy" />
                    ) : (
                      <span className="a-noimg">—</span>
                    )}
                  </span>
                  <span className="a-name">
                    <span className="a-name-txt">{d.name}</span>
                    <span className="a-meta">
                      {catName[r.category] ?? r.category} · <code>{r.slug}</code>
                    </span>
                  </span>
                </button>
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
                  <Toggle on={!d.hidden} onClick={() => set(r.slug, { hidden: !d.hidden })} />
                </div>
                <div className="a-ctr a-order">
                  <button className="a-mini" onClick={() => bumpWeight(r.slug, 1)} title="Вище">
                    ↑
                  </button>
                  <input className="a-weight" type="number" value={d.weight} onChange={(e) => set(r.slug, { weight: Math.round(Number(e.target.value) || 0) })} />
                  <button className="a-mini" onClick={() => bumpWeight(r.slug, -1)} title="Нижче">
                    ↓
                  </button>
                </div>
                <div className="a-actions">
                  <button className="a-ico" title="Редагувати" onClick={() => setActive(r.slug)}>
                    ✎
                  </button>
                </div>
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && <div className="a-empty">Нічого не знайдено</div>}
      </div>

      {sel.size > 0 && (
        <div className="a-bulk">
          <span className="a-bulk-n">{sel.size} вибрано</span>
          <button className="a-btn" onClick={() => bulk({ isNew: true })}>
            Новинка
          </button>
          <button className="a-btn" onClick={() => bulk({ isNew: false })}>
            Не новинка
          </button>
          <button className="a-btn" onClick={() => bulk({ hidden: true })}>
            Сховати
          </button>
          <button className="a-btn" onClick={() => bulk({ hidden: false })}>
            Показати
          </button>
          <select className="a-select" defaultValue="" onChange={(e) => e.target.value && (bulk({ status: e.target.value as Status }), (e.target.value = ""))}>
            <option value="">Статус…</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
          <button className="a-btn" onClick={() => bulk({ price: "" })} title="Прибрати ціну → «за запитом»">
            Ціна за запитом
          </button>
          <button className="a-link" onClick={() => setSel(new Set())}>
            Зняти вибір
          </button>
        </div>
      )}

      {activeRow && <Drawer row={activeRow} draft={draft[activeRow.slug]} edited={editedSet.has(activeRow.slug)} set={set} revert={revert} pinTop={pinTop} onClose={() => setActive(null)} catName={catName[activeRow.category] ?? activeRow.category} />}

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

function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button className={`a-toggle ${on ? "on" : ""}`} onClick={onClick} role="switch" aria-checked={on} type="button">
      <span className="a-toggle-dot" />
    </button>
  );
}

function Drawer({
  row,
  draft,
  edited,
  set,
  revert,
  pinTop,
  onClose,
  catName,
}: {
  row: Row;
  draft: Draft;
  edited: boolean;
  set: (slug: string, patch: Partial<Draft>) => void;
  revert: (slug: string) => void;
  pinTop: (slug: string) => void;
  onClose: () => void;
  catName: string;
}) {
  const slug = row.slug;
  const setLines = (key: "sizes" | "details", text: string) => set(slug, { [key]: text.split("\n") } as Partial<Draft>);
  const setColor = (i: number, patch: Partial<DraftColor>) =>
    set(slug, { colors: draft.colors.map((c, j) => (j === i ? { ...c, ...patch } : c)) });

  return (
    <div className="a-drawer-bg" onClick={onClose}>
      <aside className="a-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="a-drawer-top">
          <div>
            <div className="a-drawer-cat">{catName}</div>
            <code className="a-drawer-slug">{slug}</code>
          </div>
          <button className="a-ico" onClick={onClose} title="Закрити (Esc)">
            ✕
          </button>
        </div>

        <div className="a-drawer-body">
          <div className="a-drawer-gallery">
            {row.base.colors.map((c, i) =>
              c.photo ? (
                // eslint-disable-next-line @next/next/no-img-element -- admin preview
                <img key={i} src={img(c.photo)} alt={c.name} loading="lazy" />
              ) : null,
            )}
          </div>

          <label className="a-lbl">Назва</label>
          <input className="a-field" value={draft.name} onChange={(e) => set(slug, { name: e.target.value })} />

          <label className="a-lbl">Короткий опис (lead)</label>
          <textarea className="a-area" rows={4} value={draft.lead} onChange={(e) => set(slug, { lead: e.target.value })} />

          <div className="a-grid2">
            <div>
              <label className="a-lbl">Ціна</label>
              <input className="a-field" value={draft.price} placeholder="за запитом" onChange={(e) => set(slug, { price: e.target.value })} />
            </div>
            <div>
              <label className="a-lbl">Стара ціна</label>
              <input className="a-field" value={draft.was} placeholder="—" onChange={(e) => set(slug, { was: e.target.value })} />
            </div>
          </div>

          <div className="a-grid2">
            <div>
              <label className="a-lbl">Статус</label>
              <select className="a-field" value={draft.status} onChange={(e) => set(slug, { status: e.target.value as Status })}>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="a-lbl">Порядок</label>
              <div className="a-weight-row">
                <input className="a-field" type="number" value={draft.weight} onChange={(e) => set(slug, { weight: Math.round(Number(e.target.value) || 0) })} />
                <button className="a-btn" onClick={() => pinTop(slug)} title="Підняти в топ">
                  В топ
                </button>
              </div>
            </div>
          </div>

          <div className="a-switches">
            <button className={`a-chip ${draft.isNew ? "on" : ""}`} onClick={() => set(slug, { isNew: !draft.isNew })}>
              {draft.isNew ? "✓ " : ""}Новинка
            </button>
            <button className={`a-chip ${draft.hidden ? "danger on" : ""}`} onClick={() => set(slug, { hidden: !draft.hidden })}>
              {draft.hidden ? "Прихована" : "На сайті"}
            </button>
          </div>

          <label className="a-lbl">Розміри (кожен з нового рядка; порожньо — «за мірками»)</label>
          <textarea className="a-area" rows={2} value={draft.sizes.join("\n")} onChange={(e) => setLines("sizes", e.target.value)} />

          <label className="a-lbl">Характеристики (кожна з нового рядка)</label>
          <textarea className="a-area" rows={5} value={draft.details.join("\n")} onChange={(e) => setLines("details", e.target.value)} />

          {draft.colors.length > 0 && (
            <>
              <label className="a-lbl">Відтінки</label>
              <div className="a-colors">
                {draft.colors.map((c, i) => (
                  <div className="a-color" key={i}>
                    <input type="color" className="a-swatch" value={/^#[0-9a-f]{6}$/i.test(c.hex) ? c.hex : "#888888"} onChange={(e) => setColor(i, { hex: e.target.value })} />
                    <input className="a-field" value={c.name} onChange={(e) => setColor(i, { name: e.target.value })} />
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="a-drawer-foot">
          <a className="a-link" href={`/product/${slug}`} target="_blank" rel="noreferrer">
            Відкрити на сайті ↗
          </a>
          {edited && (
            <button className="a-link a-danger" onClick={() => revert(slug)}>
              Скинути правки
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
