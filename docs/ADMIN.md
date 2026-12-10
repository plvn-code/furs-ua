# Admin panel — `/admin`

A lightweight panel for the brand manager / developer to tune merchandising **without re-running the
Python scrape pipeline**. It edits a separate `src/data/overrides.json` that the site applies on top of
the generated `src/data/catalog.json`, so `scripts/build.py` never clobbers these hand edits.

## What it edits (per model)
- **Ціна / Стара ціна** — the price string as the brand writes it («7 350 €», «від 3 300 $»); empty = «Ціна за запитом».
- **Статус** — В наявності / Єдиний екземпляр / Під замовлення.
- **Новинка** — the «new» badge and the home «new in» rail.
- **На сайті** — hide a model from the whole site (catalog, product page, sitemap) without deleting it.
- **Порядок** — sort weight; higher floats a model earlier (inline ↑/↓ or «В топ» in the drawer).
- **Назва / Короткий опис / Розміри / Характеристики / Відтінки (назва + колір)** — full editor in the side drawer (click a row).

Only fields that differ from the base are stored, so `overrides.json` stays a small, reviewable diff.

## Panel features
- Search + category/status filters + «Усі / Змінені / Приховані / Без ціни» views, live stat tiles.
- **Bulk actions** — tick rows → mark «новинка», hide/show, set status, drop price to «за запитом».
- **Export / Import** `overrides.json` (↓ json / ↑ json in the top bar).
- **Light / dark** theme toggle, Ctrl+S save, unsaved-changes guard, mobile layout.

## Access
Username `ADMIN_USER` + password `ADMIN_PASSWORD` (`.env.local`; set the **same** values in Vercel env for production).
Unset → local default `furs` / `furs-admin` (dev only). The panel is `noindex` and disallowed in `robots.txt`.

## Publishing the changes
- **Locally** (`npm run dev`) saving writes the file and the site reflects it immediately.
- **Production** on Vercel is read-only, so saving there is disabled; the panel offers to download `overrides.json`.
  To publish: put the file at `src/data/overrides.json`, commit it, and deploy via the CLI
  (`vercel --global-config ~/.vercel-crm deploy --prod --yes`).

The recommended workflow: run the panel locally, edit, Save (Ctrl+S), commit `overrides.json`, deploy.

## Future (optional)
For instant online edits by the client, swap the file store in `src/lib/overrides-store.ts` for a KV/Blob
backend and read it at request time — the merge layer (`src/lib/overrides.ts`) stays the same.
