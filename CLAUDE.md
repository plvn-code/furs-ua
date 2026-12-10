# FURS_UA — online store (client project)

Store for **FURS_UA** (Instagram @furs_ua, 25,5K followers, 5 193 posts + second account @furs_uaa; bio «ШУБЫ | КОЖАНЫЕ ИЗДЕЛИЯ | ПАЛЬТО | ЖИЛЕТЫ · LUXURY FUR ATELIER · Est. 2007 · Натуральный мех • Индивидуальный пошив · 📍Примерка: Харьков | ул. Клочковская, 93 · Киев | ЖК Manhattan · +380 (63) 196 7785»). Natural fur coats (sable, marten, mink, lynx, chinchilla, silver fox, llama), vests, coats with fur, cashmere jackets, denim jackets with fur. Showrooms in Kharkiv (ЖК «Німецький проєкт») and Kyiv; fittings in every city of Ukraine; instalments (shop/bank), crypto payments, worldwide delivery, lifetime service + guarantee. Orders in **Instagram Direct** / phone. The owner of this repo is a developer (studio Superio) building the site for the client.

Telegram channel **@furss_ua** (t.me/furss_ua, 1,1K) — products with prices; texts scraped from the public t.me/s/ preview (2026-12-08). **Photos must be originals**: t.me/s/ gives only 533×800 — download full size through Telegram Web (web.telegram.org/k, logged in in the user's Chrome via Playwright): `rootScope.managers.appMessagesManager.reloadMessages(peerId, [2**32 + msgId])` → `appDownloadManager.downloadMedia({media: photo, thumb: largestSize})` → base64 → research/raw/tg<post>_<i>.jpg (album photo i = i-th photo message of the post's grouped_id). Videos are 720p originals on t.me/s/ too.

**Client photo shoots — Telegram group «Furs_ua web»** (3 members: the brand's manager + our account; peerId -5375104563). On 2026-12-08 the manager forwarded ~430 photos as *files* (3024×4032 JPG / HEIC / CR2, up to 6240 px) + 137 videos (11 GB, not used) + screenshots of the site with price/status notes. `research/tg/group.json` = message list, `research/grp/info.json` = file names/sizes, `research/grp/sel.json` = which messages went to which product. Photo id `g<message id>`; overrides + 7 new models live at the end of `scripts/catalog.py`. Download method: in Telegram Web, `appDownloadManager` / file-download DC connections hang for documents — call `rootScope.managers.apiManager.invokeApi('upload.getFile', {location: inputDocumentFileLocation, offset, limit: 1MB, precise: true}, {dcId})` (main connection, no `fileDownload`), 8 files in parallel ≈ 1.2 MB/s, and POST the bytes to a tiny local receiver on 127.0.0.1:8765 (Chrome allows https→localhost). Then `scripts/grp_raw.sh` (sips → research/raw/g<id>.jpg, long side 2600) → build.py (g* exported at 1200×1600, q86). Originals were deleted after the build.

Brief (2026-12-01): premium, very high quality, beautiful; **white**; harmonious photo cards; **video background in the first block** (a beautiful fur video); references **manzari.com.ua** (video hero, centred thin logo, two big collection tiles) and **onebyone.ua** (layout, typography).

**Talk to the user in Russian.** Site copy: **Ukrainian only** (captions are Russian — translated). Read `docs/STATUS.md` first.

## Commands
```bash
./scripts/restart.sh                        # npm run build + restart production preview on :3050
npm run dev -- -p 3051                      # dev
npm run lint && npx tsc --noEmit            # must stay clean
open -a "Google Chrome" http://localhost:3050
~/Desktop/nudes/research/.venv/bin/python -I scripts/frames.py   # research/vid/<reel>.mp4 → research/raw/V_<code>_<k>.jpg (clean reel frames)
~/Desktop/nudes/research/.venv/bin/python -I scripts/tg_frames.py # research/tg (Telegram photos + videos) → research/raw/tg*.jpg
~/Desktop/nudes/research/.venv/bin/python -I scripts/build.py    # scripts/catalog.py + research/raw → src/data/catalog.json + public/images
~/Desktop/nudes/research/.venv/bin/python -I scripts/brand.py    # icon.png, apple-icon.png, opengraph-image.jpg (wordmark drawn with Baskerville)
```
`node_modules` is a symlink to `~/Desktop/nudes/node_modules` (same package.json) — the user's disk is tight. Base code copied from ~/Desktop/brillea (onebyone layout), reworked. ffmpeg = `imageio_ffmpeg` binary from the nudes venv. GitHub: plvn-code/furs-ua (public, `~/.local/bin/gh`). Vercel: vladgogal account, `vercel --global-config ~/.vercel-crm deploy --prod --yes` (project furs-ua) → https://furs-ua.vercel.app, CLI deploys only (no GitHub auto-deploy). Commit + push + deploy after each finished task. Env: NEXT_PUBLIC_SITE_URL set; noindex until launch.

## Design
- **Logo = the brand's bag**: «FURS_UA» in a classic roman between two pairs of thin rules → `Wordmark` in `components/Brand.tsx`, live text in **Cormorant Garamond** (`--roman`, next/font, used only for the logo and a few roman display lines). UI font = **Commissioner** (onebyone's TT Norms Pro twin).
- **Hero** (`components/Hero.tsx`): full-screen muted loop video — Pexels free clip #11928954 (woman in a white fur-hooded coat over a misty lake), slowed to 0.8×: `public/video/hero.mp4` (1920×1080) + `hero-m.mp4` (9:16 crop for phones) + posters. White logo + «Luxury fur atelier», CTAs, pause button. Autoplay retries on tab focus / first touch; a manual pause is kept. Header transparent over it.
- Home (7 sections, premium rules from memory: light uppercase heads, no numbering/counters/emoji/marquee): hero → collections (manzari-style 2 big tiles Соболь/Куниця + 4 tiles) → new in (edit) → campaign «Нова колекція. Нові ікони.» (studio photos + the brand's backstage reel `public/video/backstage.mp4`) → statement «Розкіш, яку видно без логотипів» (their own line, roman, milk bg) → atelier service (6 lines) → showrooms Харків · Київ. Footer = consultation CTA + huge roman wordmark.
- The note bar shows one rotating line (not a ticker). The **FURS_UA layer** is appended at the end of `globals.css` (`.fu-*`); the file carries legacy layers from earlier projects.

## Data
- `scripts/catalog.py` — **curated by hand** from captions: slug, name (fur + shade + detail), category (sable / marten / mink / rare / vests / outer), status (in / one = єдиний екземпляр / order = пошив), sizes ([] = «підберемо / за мірками»), lead, details, colours `(name, hex, [photo ids])`, source post. `ED` = editorial frames (1350×1800), `FOCUS` = crop x, `CROP` = vertical window that keeps captions burned into reels out of the card, `PAD` = product shots fitted on white.
- Photo ids: `<post code>_<i>` or `V_<reel code>_<k>` (frame at (k+0.5)/8 of the reel); Telegram: `tg<post>_<i>` (photo) or `tgv<post>_<v>_<k>` (video frame). `TG_PRODUCTS` (22 models, source `tg/<id>`) are appended to `PRODUCTS`. Most brand content = mirror selfies in the showroom; studio shoots: Db780csDQ_m, DdLbRB-jacL, Dc2t0ekjK93 (sable), DcLVFaPDU9-, DdZnt90gH9O (silver fox), DcRNdUwDZPc (Mercedes).
- Raw photos / reels / Telegram videos were deleted after the build; `research/tg/tg.json` (402 posts), `research/ig.json` (148 posts, CDN URLs expire), `hl.json` (14 highlights), `posts.txt` (captions) are kept. To add photos: re-scrape (Playwright, see memory) → research/raw → build.py.
- `src/lib/catalog.ts` (types, CATEGORIES, STATUS, LENGTH_FILTER, query, toCard), `site.ts` (showrooms, phone, hours, Direct, Telegram), `format.ts` (`PRICE_SIGN = "Ціна за запитом"` for models without a price, `PRICE_LIVE` note), `info.ts` (atelier, fitting, payment, care, contacts), `order.ts` (showroom Kharkiv/Kyiv, fitting in my city, NP, abroad).
- Never invent facts.
- **Naming rule (client, 2026-12-10):** a fur piece is always «шуба» — never «куртка» / «хутряна куртка» (куртка = only down jackets). Renamed slugs are 308-redirected in `next.config.ts`.

## Routes
`/` · `/catalog` (?c= new|one|sable|marten|mink|rare|vests|outer, ?len=short|mid|long, ?sort=old, ?q=) · `/product/[slug]` · `/about` · `/info/[atelier|fitting|payment|care|contacts]` · `/cart` · `/checkout` → `api/orders` · `/wishlist`.

## Orders
**Product page CTA (client, 2026-12-09):** the main button (and the sticky bar) is «Звʼязатися з менеджером» → Telegram https://t.me/mgrbyfurs_uaa (`site.managerUrl`); no «add to request» on the product page any more. Footer lists both Instagrams (@furs_ua, @furs_uaa).
Prices from the Telegram channel: `price` (display string, e.g. «7 350 €», «від 3 300 $») + optional `was` (crossed out) in catalog.py; no price → «Ціна за запитом». The price is quoted in the request text. The bag = a **request for a fitting**. `/api/orders` validates slug/size/colour. With `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID` → message to the brand's Telegram; without the bot it returns `direct: true` + text → «Скопіювати» / «Надіслати в Direct».

## Rules
- Never put state-driven classes on a `[data-reveal]` element — Reveal sets `data-in`.
- Playwright: inject `*{transition:none!important;animation:none!important}` + `[data-reveal]{opacity:1}` and scroll before full-page screenshots.
- Check 390 px and 1440 px after visible changes.
