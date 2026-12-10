# FURS_UA — status

## Done (2026-12-01)
- Next.js store on :3050 — white, premium boutique layout (onebyone.ua + manzari.com.ua), Ukrainian copy, checked at 390 px and 1440 px.
- Instagram @furs_ua / @furs_uaa read: 148 latest posts (Nov 2024 – Dec 2026) + 14 highlights. Catalogue: **42 models** (12 sable, 7 marten, 9 mink, 5 lynx/chinchilla/silver fox/llama, 3 vests, 5 coats & jackets), 126 photos cut to one 3:4 format; reel captions kept out of the frames.
- Logo recreated from their shopping bag (FURS_UA between double rules); favicon + link preview.
- Video hero (stock clip from Pexels, free licence), backstage reel of the 2026/27 shoot, collections, new in, campaign, statement, atelier service, showrooms; catalogue with fur / length filters; product page; about; 5 info pages; request for a fitting → Direct text (no bot yet); wishlist; 404.
- Prices: «Ціна за запитом» everywhere.

## Telegram update (2026-12-08)
- Channel @furss_ua (public t.me/s/ preview, 402 posts Aug–Dec 2026) read: **22 new models** with photos (533×800 as served) or clean frames from 720p videos, and **prices for 39 of 64 models** (€ / $ / грн as the brand writes them, special price shown with the old one crossed out). Every price carries the note that the manager confirms the current price (the channel says fur prices change).
- Not added: SENZA TEMPO dresses (partner brand, 7 000 грн), sold-out/old posts without media, the Manzari-made sable (#686).

## Client photo shoots (2026-12-08, Telegram group «Furs_ua web»)
- The manager sent ~430 original photos (12–26 MP). 136 of them now replace reel frames / selfies on **26 models** and make **8 new models** (люксова куниця — the escalator shoot, corrected by the manager; соболина куртка з капюшоном, соболина куртка оверсайз, довга куниця Lavender 115 см — 5 200 $, біла рись, графітова шуба оверсайз, смарагдова куртка, хутряна куртка з капюшоном і поясом). Cards are now 1200×1600. Home: category covers + new-in use the new shoots.
- Manager's notes applied: плюшева норка 2 200 $, курточка з лами 450 $, Lavender з шаллю 10 500 €, норка пастель з риссю 3 500 €, baum marten Lavender 70 см 7 500 €, графіт соболь 135 см 23 500 €, чорнобурка 75 см 1 500–1 700 $; «під замовлення»: шиншила з шаллю, шуба з шиншили, канадська норка «крестовка», соболь Dark зі сивиною, жилет Tortora (also without price — «вот сюда под заказ, без цены» was read as this vest).
- Still on video frames (no photos in the group): норковий бомбер, піджак, brown 75, перлина 70, кристал 70, англійський комір, перлина з риссю, пастель з риссю 65, чорна чорнобурка, пальто camel, тонована куниця, lavender 70/75, комбінована норка, жилет Tortora, джинсовка, кашемірові куртки.

## Next
- GitHub: github.com/plvn-code/furs-ua (public, main). Vercel: project furs-ua on vladgogal → https://furs-ua.vercel.app (CLI deploys only). noindex until the real domain.
- Telegram bot for requests (optional): `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`.

## Questions for the client
1. Prices — now shown from the Telegram channel; which are still current? Models without a price show «Ціна за запитом». Captions mention: Lavender sable €6 500, coat with lynx collar $1 500, cashmere jackets €1 300 (promo till 10.10), vests $100, silver fox from $900, marten from €4 000.
2. Which models are sold out (many are «єдиний екземпляр»).
3. Kyiv showroom: exact address in ЖК Manhattan and hours; Kharkiv hours (10–20 from a 2025 caption).
4. Instalment terms (banks, months), crypto (which coins), return/exchange terms, guarantee terms.
5. The hero video is a stock clip — do they have their own horizontal campaign video? It would replace it 1:1.
6. Leather goods (python, «dragon», calf) are in the bio but there are no recent posts — add a category?
7. Model names — we use descriptive names; do they want their own?
8. New models from the shoots: fur type of the emerald and graphite jackets and of the hooded belted jacket (powder / navy), prices, and whether 5519 «под заказ, без цены» meant the Tortora vest.
9. Photos for the models still shown with video frames (list above).

## 2026-12-09
- Product page: «Звʼязатися з менеджером» → t.me/mgrbyfurs_uaa (main button + sticky bar) instead of adding to the request bag.
- Footer: both Instagram accounts (@furs_ua, @furs_uaa).

## 2026-12-10 — Admin panel (`/admin`)
- Merchandising panel: edit price / old price / status / «новинка» / visibility / sort order / name / lead per model, with search, category + status filters, «змінені / приховані / без ціни» views, stats, Ctrl+S save, unsaved-changes guard.
- Edits are stored in `src/data/overrides.json` (sparse — only real deltas) and merged over the generated catalog in `src/lib/overrides.ts` → `catalog.ts`, so `build.py` never overwrites them; hidden models drop from the whole site + sitemap.
- Auth: signed expiring cookie, password `ADMIN_PASSWORD` (`.env.local`; local default `furs-admin`). `/admin` is noindex + robots-disallowed.
- Prod (Vercel) filesystem is read-only → Save offers a download + deploy steps; locally Save writes the file and the site reflects it immediately. See `docs/ADMIN.md`.

## 2026-12-10 — client edits (admin screenshots)
- «Соболина куртка з капюшоном / оверсайз» → «Шуба з люксової куниці з капюшоном / оверсайз», moved to Куниця (slugs kunytsia-z-kapiushonom, kunytsia-oversize).
- «Смарагдова хутряна куртка» → «Шуба з шиншили смарагдового кольору»; «Куртка з рисі» → «Шуба з рисі»; «Хутряна куртка з капюшоном і поясом» → «Шуба з капюшоном і поясом»; «Курточка з лами» → «Шуба з лами».
- «Пальто з соболем Lavender» merged into «Пальто з фінським песцем» (shades Бежевий / Шоколад / Camel, 450 $, в наявності — confirm the price with the client; the old card was 1 500 €, під замовлення).
- Old URLs 308 → new ones (next.config.ts redirects).
- Open: category «Пальто та куртки» and two non-fur items still say «куртка» (Кашемірова куртка з хутром, Курточка з пітона).

## 2026-12-10 (evening) — channel @furss_ua posts 818–880 + manager's files from the group
- Prices + full descriptions from the newest channel posts (translated) for: sobol-dark-shal 12 500 €, norkove-palto-110-135 3 500 $ (+ сірий shade),
  sobol-syvyna-90 (big discount, no number → «за запитом»), dzhynsovka 10 000–14 000 грн, shuba-z-lamy 450 $ (+ мʼятний, бордовий),
  chornoburka-55 → «Шуби з чорнобурки, 55–75 см» від 1 000 $, baum-marten-lavender 7 350 € (was 7 500 €), norka-z-komirom-z-kunytsi 2 650–2 900 $,
  norka-perlyna-z-rysiu 2 850 $ (65–70 см), palto-z-pestsem 450 $ (+ чорний).
- «Шуба з рисі, білий підбір» = fox imitating lynx per the channel → `lysytsia-pid-rys`, 100 000 грн (old URL redirects).
- New: sobolyna-shuba-yalynka-140 (20 000 €), norka-pastel-65 (4 000 $), norka-hrafit-100 (1 500 $), chorna-norka-z-kapiushonom-100 (2 500 $),
  norka-palamin-z-rysiu (2 500 $), palto-z-rysiu-80 (1 350 €), category «Блузи та сорочки» (SENZA TEMPO blouse 4 700 грн ×4 colours, shirt 5 500 грн).
- Group files 6448–6517 (event + showroom, originals) placed on: lysytsia-pid-rys, sobol-dark-shal, chornoburka-55, norka-hrafit-100, norka-z-komirom-z-kunytsi (Махагон), shuba-z-lamy (Бордовий).
  Not placed (fur not identifiable): 6495, 6496, 6499, 6500, 6503, 6505, 6507–6511 (group shots, dark hooded coat).
- Still no price in the channel: 30 models (IG-only or the group shoots) → «Ціна за запитом».
