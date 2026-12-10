"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Status = "in" | "one" | "order";
type ColorOverride = { name: string; hex: string; photos?: string[] };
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
type BaseColor = { name: string; hex: string; photo: string | null; photos: string[] };
type Base = { name: string; lead: string; price: string | null; was: string | null; status: Status; isNew: boolean; sizes: string[]; details: string[]; colors: BaseColor[] };
type Row = { slug: string; category: string; photo: string | null; base: Base; override: Override };
type DraftColor = { name: string; hex: string; photo: string | null; photos: string[] };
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
const STATUS_SHORT: Record<Status, string> = { in: "В наявності", one: "Єдиний", order: "Під замовлення" };
const STATUSES: Status[] = ["in", "one", "order"];
/** catalogue photo id → its webp; an uploaded photo is already a URL */
const img = (id: string) => (id.includes("/") ? id : `/images/p/${id}.webp`);

/** Shrink a picked photo in the browser (long side ≤ 2000 px, JPEG) so uploads stay small and fast on mobile data. */
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const k = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * k);
  const h = Math.round(bmp.height * k);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/jpeg", 0.86));
}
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
    colors: base.colors.map((c, i) => ({ name: o.colors?.[i]?.name ?? c.name, hex: o.colors?.[i]?.hex ?? c.hex, photo: c.photo, photos: o.colors?.[i]?.photos ?? c.photos })),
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
  const colors: ColorOverride[] = d.colors.map((c, i) => ({
    name: c.name.trim() || "—",
    hex: c.hex,
    ...(eq(c.photos, base.colors[i]?.photos ?? []) ? {} : { photos: c.photos }),
  }));
  if (colors.some((c, i) => c.name !== base.colors[i]?.name || c.hex !== base.colors[i]?.hex || c.photos)) e.colors = colors;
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
  const [view, setView] = useState<"all" | "edited" | "hidden" | "noprice">("all");
  const [active, setActive] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [toast, setToast] = useState<{ msg: string; kind: "ok" | "err" } | null>(null);
  const [busy, setBusy] = useState(false);
  const [dark, setDark] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = localStorage.getItem("fu_admin_theme");
    setDark(t ? t === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches);
  }, []);
  useEffect(() => {
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
  }, [dark]);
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
      if (view === "edited" && !editedSet.has(r.slug)) return false;
      if (view === "hidden" && !d.hidden) return false;
      if (view === "noprice" && d.price.trim()) return false;
      if (s && !`${d.name} ${r.slug} ${catName[r.category] ?? ""}`.toLowerCase().includes(s)) return false;
      return true;
    });
    return list.sort((a, b) => (draft[b.slug].weight ?? 0) - (draft[a.slug].weight ?? 0) || Number(draft[b.slug].isNew) - Number(draft[a.slug].isNew));
  }, [rows, draft, q, cat, view, editedSet, catName]);

  const set = useCallback((slug: string, patch: Partial<Draft>) => setDraft((d) => ({ ...d, [slug]: { ...d[slug], ...patch } })), []);
  /** functional variant — for async results (photo uploads) that land after other edits */
  const update = useCallback((slug: string, fn: (d: Draft) => Partial<Draft>) => setDraft((d) => ({ ...d, [slug]: { ...d[slug], ...fn(d[slug]) } })), []);
  const revert = useCallback((slug: string) => setDraft((d) => ({ ...d, [slug]: draftFrom(bases[slug], {}) })), [bases]);

  const flash = (msg: string, kind: "ok" | "err" = "ok") => {
    setToast({ msg, kind });
    setTimeout(() => setToast(null), 2600);
  };

  const maxWeight = useMemo(() => rows.reduce((m, r) => Math.max(m, draft[r.slug].weight ?? 0), 0), [rows, draft]);
  const pinTop = (slug: string) => set(slug, { weight: maxWeight + 1 });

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
      if (e.key === "Escape") {
        setActive(null);
        setMenu(false);
      }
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

  // lock body scroll while a full-screen sheet is open (mobile)
  useEffect(() => {
    const open = active || menu;
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [active, menu]);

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

  const activeRow = active ? rows.find((r) => r.slug === active) ?? null : null;

  const VIEWS = [
    { v: "all", label: "Усі", n: stats.total },
    { v: "edited", label: "Змінені", n: stats.edited },
    { v: "noprice", label: "Без ціни", n: stats.noPrice },
    { v: "hidden", label: "Приховані", n: stats.hidden },
  ] as const;

  return (
    <div className={`fuadmin ${dark ? "dark" : ""}`}>
      <header className="a-top">
        <div className="a-top-l">
          <span className="a-mark">FURS_UA</span>
          <span className="a-sub">{stats.total} моделей · {stats.visible} на сайті</span>
        </div>
        <div className="a-top-r">
          {dirty ? <span className="a-dirty">● {stats.edited}</span> : <span className="a-clean">✓</span>}
          <button className="a-ico-btn" onClick={toggleTheme} aria-label="Тема">
            {dark ? "☀" : "☾"}
          </button>
          <button className="a-ico-btn" onClick={() => setMenu(true)} aria-label="Меню">
            ⋯
          </button>
        </div>
      </header>

      {readOnly && (
        <div className="a-banner">
          Сховище не підключено — правки не зберігаються. Задайте <code>BLOB_READ_WRITE_TOKEN</code> на Vercel, або правте локально.{" "}
          <button className="a-link" onClick={download}>Завантажити overrides.json</button>
        </div>
      )}
      {usingDefault && !readOnly && (
        <div className="a-banner a-banner-soft">
          Пароль за замовчуванням. Задайте <code>ADMIN_USER</code> і <code>ADMIN_PASSWORD</code> у налаштуваннях.
        </div>
      )}

      <div className="a-controls">
        <div className="a-search-wrap">
          <input className="a-search" placeholder="Пошук за назвою або артикулом…" value={q} onChange={(e) => setQ(e.target.value)} inputMode="search" />
          {q && (
            <button className="a-search-x" onClick={() => setQ("")} aria-label="Очистити">
              ✕
            </button>
          )}
        </div>
        <div className="a-chips">
          {VIEWS.map((x) => (
            <button key={x.v} className={`a-chip-f ${view === x.v ? "on" : ""}`} onClick={() => setView(x.v)}>
              {x.label}
              <span className="a-chip-n">{x.n}</span>
            </button>
          ))}
        </div>
        <select className="a-catsel" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">Всі категорії</option>
          {cats.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="a-list">
        {filtered.map((r) => {
          const d = draft[r.slug];
          const edited = editedSet.has(r.slug);
          return (
            <article key={r.slug} className={`a-card ${edited ? "is-edited" : ""} ${d.hidden ? "is-hidden" : ""}`}>
              <button className="a-card-hit" onClick={() => setActive(r.slug)} aria-label={`Редагувати ${d.name}`}>
                <span className="a-thumb">
                  {(d.colors.find((c) => c.photos.length)?.photos[0] ?? r.photo) ? (
                    // eslint-disable-next-line @next/next/no-img-element -- admin thumbnail
                    <img src={img(d.colors.find((c) => c.photos.length)?.photos[0] ?? r.photo!)} alt="" loading="lazy" />
                  ) : (
                    <span className="a-noimg">—</span>
                  )}
                  {d.hidden && <span className="a-thumb-badge">сховано</span>}
                </span>
                <span className="a-card-main">
                  <span className="a-card-name">{d.name}</span>
                  <span className="a-card-meta">{catName[r.category] ?? r.category}</span>
                  <span className="a-card-price">
                    {d.price.trim() ? (
                      <>
                        {d.price}
                        {d.was.trim() && <span className="a-was">{d.was}</span>}
                      </>
                    ) : (
                      <span className="a-noprice">Ціна за запитом</span>
                    )}
                    {d.isNew && <span className="a-tag-new">NEW</span>}
                  </span>
                  <span className={`a-card-status s-${d.status}`}>{STATUS_SHORT[d.status]}</span>
                </span>
                <span className="a-card-go">›</span>
              </button>
              <div className="a-card-quick">
                <button className={`a-qtoggle ${!d.hidden ? "on" : ""}`} onClick={() => set(r.slug, { hidden: !d.hidden })}>
                  {d.hidden ? "Показати" : "На сайті"}
                </button>
                <button className={`a-qtoggle ${d.isNew ? "on" : ""}`} onClick={() => set(r.slug, { isNew: !d.isNew })}>
                  {d.isNew ? "✓ Новинка" : "Новинка"}
                </button>
                <button className="a-qedit" onClick={() => setActive(r.slug)}>
                  Редагувати
                </button>
              </div>
            </article>
          );
        })}
        {filtered.length === 0 && <div className="a-empty">Нічого не знайдено</div>}
      </div>

      <div className="a-spacer" />

      <div className={`a-savebar ${dirty ? "show" : ""}`}>
        <span className="a-savebar-txt">{dirty ? `${stats.edited} незбережених правок` : "Усе збережено"}</span>
        <button className="a-save" onClick={save} disabled={!dirty || busy || readOnly}>
          {busy ? "Зберігаю…" : readOnly ? "Лише читання" : "Зберегти"}
        </button>
      </div>

      {activeRow && (
        <Editor
          row={activeRow}
          draft={draft[activeRow.slug]}
          edited={editedSet.has(activeRow.slug)}
          set={set}
          update={update}
          revert={revert}
          pinTop={pinTop}
          onClose={() => setActive(null)}
          catName={catName[activeRow.category] ?? activeRow.category}
          readOnly={readOnly}
        />
      )}

      {menu && (
        <div className="a-sheet-bg" onClick={() => setMenu(false)}>
          <div className="a-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="a-sheet-grip" />
            <h3 className="a-sheet-title">Меню</h3>
            <button className="a-sheet-item" onClick={() => (download(), setMenu(false))}>
              ↓ Експорт overrides.json
            </button>
            <button className="a-sheet-item" onClick={() => importRef.current?.click()}>
              ↑ Імпорт overrides.json
            </button>
            <input ref={importRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && (importFile(e.target.files[0]), setMenu(false))} />
            <button className="a-sheet-item" onClick={() => (toggleTheme(), setMenu(false))}>
              {dark ? "☀ Світла тема" : "☾ Темна тема"}
            </button>
            <a className="a-sheet-item" href="/" target="_blank" rel="noreferrer">
              ↗ Відкрити сайт
            </a>
            <button className="a-sheet-item danger" onClick={logout}>
              Вийти
            </button>
            <button className="a-sheet-close" onClick={() => setMenu(false)}>
              Закрити
            </button>
          </div>
        </div>
      )}

      {toast && <div className={`a-toast ${toast.kind}`}>{toast.msg}</div>}
    </div>
  );
}

function Editor({
  row,
  draft,
  edited,
  set,
  update,
  revert,
  pinTop,
  onClose,
  catName,
  readOnly,
}: {
  row: Row;
  draft: Draft;
  edited: boolean;
  set: (slug: string, patch: Partial<Draft>) => void;
  update: (slug: string, fn: (d: Draft) => Partial<Draft>) => void;
  revert: (slug: string) => void;
  pinTop: (slug: string) => void;
  onClose: () => void;
  catName: string;
  readOnly: boolean;
}) {
  const slug = row.slug;
  const setLines = (key: "sizes" | "details", text: string) => set(slug, { [key]: text.split("\n") } as Partial<Draft>);
  const setColor = (i: number, patch: Partial<DraftColor>) => set(slug, { colors: draft.colors.map((c, j) => (j === i ? { ...c, ...patch } : c)) });
  const [uploading, setUploading] = useState<Record<number, number>>({});
  const [photoErr, setPhotoErr] = useState("");
  const total = draft.colors.reduce((n, c) => n + c.photos.length, 0);

  // functional updates — several uploads may finish while the drawer is open
  const patchPhotos = (i: number, fn: (photos: string[]) => string[]) => setColor(i, { photos: fn(draft.colors[i].photos) });
  const appendPhoto = (i: number, url: string) => update(slug, (d) => ({ colors: d.colors.map((c, j) => (j === i ? { ...c, photos: [...c.photos, url] } : c)) }));

  const removePhoto = (i: number, k: number) => {
    if (total <= 1) {
      setPhotoErr("У моделі має лишитися хоча б одне фото.");
      return;
    }
    setPhotoErr("");
    patchPhotos(i, (p) => p.filter((_, j) => j !== k));
  };
  const movePhoto = (i: number, k: number, dir: -1 | 1) =>
    patchPhotos(i, (p) => {
      const to = k + dir;
      if (to < 0 || to >= p.length) return p;
      const next = [...p];
      [next[k], next[to]] = [next[to], next[k]];
      return next;
    });

  async function addPhotos(i: number, files: FileList | null) {
    if (!files?.length) return;
    setPhotoErr("");
    for (const file of Array.from(files)) {
      setUploading((u) => ({ ...u, [i]: (u[i] ?? 0) + 1 }));
      try {
        const body = await shrink(file);
        const res = await fetch("/api/admin/upload", { method: "POST", headers: { "Content-Type": "image/jpeg", "x-slug": slug }, body });
        const data = (await res.json().catch(() => ({}))) as { ok?: boolean; url?: string; error?: string };
        if (data.ok && data.url) appendPhoto(i, data.url);
        else setPhotoErr(data.error || "Не вдалося завантажити фото");
      } catch {
        setPhotoErr(`Не вдалося прочитати «${file.name}». Надішліть фото у форматі JPG або PNG.`);
      } finally {
        setUploading((u) => ({ ...u, [i]: Math.max(0, (u[i] ?? 1) - 1) }));
      }
    }
  }

  return (
    <div className="a-sheet-bg" onClick={onClose}>
      <aside className="a-editor" onClick={(e) => e.stopPropagation()}>
        <header className="a-editor-top">
          <button className="a-editor-back" onClick={onClose} aria-label="Назад">
            ‹ Назад
          </button>
          <span className="a-editor-cat">{catName}</span>
          {edited ? (
            <button className="a-editor-reset" onClick={() => revert(slug)}>
              Скинути
            </button>
          ) : (
            <span className="a-editor-reset-ph" />
          )}
        </header>

        <div className="a-editor-body">
          <label className="a-lbl">
            Фото <span className="a-hint">(перше — головне на картці; зміни зʼявляться на сайті після «Зберегти»)</span>
          </label>
          {draft.colors.map((c, i) => (
            <div className="a-photos" key={i}>
              {draft.colors.length > 1 && (
                <p className="a-photos-h">
                  <span className="a-photos-dot" style={{ background: c.hex }} /> {c.name}
                </p>
              )}
              <div className="a-photos-grid">
                {c.photos.map((id, k) => (
                  <figure className="a-ph" key={id}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- admin preview */}
                    <img src={img(id)} alt="" loading="lazy" />
                    {k === 0 && <span className="a-ph-main">Головне</span>}
                    <button className="a-ph-x" aria-label="Видалити фото" onClick={() => removePhoto(i, k)}>
                      ✕
                    </button>
                    <span className="a-ph-move">
                      <button aria-label="Посунути ліворуч" disabled={k === 0} onClick={() => movePhoto(i, k, -1)}>
                        ‹
                      </button>
                      <button aria-label="Посунути праворуч" disabled={k === c.photos.length - 1} onClick={() => movePhoto(i, k, 1)}>
                        ›
                      </button>
                    </span>
                  </figure>
                ))}
                {Array.from({ length: uploading[i] ?? 0 }, (_, k) => (
                  <span className="a-ph a-ph-wait" key={`w${k}`}>
                    <span className="a-spin" />
                  </span>
                ))}
                {!readOnly && (
                  <label className="a-ph a-ph-add">
                    <input type="file" accept="image/*" multiple hidden onChange={(e) => (addPhotos(i, e.target.files), (e.target.value = ""))} />
                    <span className="a-ph-plus">+</span>
                    <span>Додати фото</span>
                  </label>
                )}
              </div>
            </div>
          ))}
          {photoErr && <p className="a-ph-err">{photoErr}</p>}

          <label className="a-lbl">Назва</label>
          <input className="a-field" value={draft.name} onChange={(e) => set(slug, { name: e.target.value })} />

          <label className="a-lbl">Короткий опис</label>
          <textarea className="a-area" rows={4} value={draft.lead} onChange={(e) => set(slug, { lead: e.target.value })} />

          <div className="a-grid2">
            <div>
              <label className="a-lbl">Ціна, €</label>
              <input className="a-field" value={draft.price} placeholder="за запитом" inputMode="numeric" onChange={(e) => set(slug, { price: e.target.value })} />
            </div>
            <div>
              <label className="a-lbl">Стара ціна</label>
              <input className="a-field" value={draft.was} placeholder="—" inputMode="numeric" onChange={(e) => set(slug, { was: e.target.value })} />
            </div>
          </div>

          <label className="a-lbl">Статус</label>
          <div className="a-radio">
            {STATUSES.map((s) => (
              <button key={s} className={`a-radio-opt ${draft.status === s ? "on" : ""}`} onClick={() => set(slug, { status: s })}>
                {STATUS_LABEL[s]}
              </button>
            ))}
          </div>

          <div className="a-switches">
            <button className={`a-switch ${draft.isNew ? "on" : ""}`} onClick={() => set(slug, { isNew: !draft.isNew })}>
              <span className="a-switch-dot" />
              Новинка
            </button>
            <button className={`a-switch ${!draft.hidden ? "on" : ""}`} onClick={() => set(slug, { hidden: !draft.hidden })}>
              <span className="a-switch-dot" />
              {draft.hidden ? "Прихована" : "На сайті"}
            </button>
          </div>

          <label className="a-lbl">Порядок у каталозі</label>
          <div className="a-weight-row">
            <input className="a-field" type="number" value={draft.weight} onChange={(e) => set(slug, { weight: Math.round(Number(e.target.value) || 0) })} />
            <button className="a-btn" onClick={() => pinTop(slug)}>
              Підняти в топ
            </button>
          </div>

          <label className="a-lbl">Розміри <span className="a-hint">(кожен з нового рядка; порожньо — «за мірками»)</span></label>
          <textarea className="a-area" rows={2} value={draft.sizes.join("\n")} onChange={(e) => setLines("sizes", e.target.value)} />

          <label className="a-lbl">Характеристики <span className="a-hint">(кожна з нового рядка)</span></label>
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

          <a className="a-open-site" href={`/product/${slug}`} target="_blank" rel="noreferrer">
            Відкрити на сайті ↗
          </a>
        </div>

        <footer className="a-editor-foot">
          <button className="a-done" onClick={onClose}>
            Готово
          </button>
        </footer>
      </aside>
    </div>
  );
}
