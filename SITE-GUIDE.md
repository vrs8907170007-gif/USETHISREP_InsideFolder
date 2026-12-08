# Vishal Singh — Website Project Guide

Read this first before any change. Baseline imported 8 Nov 2026 from `vishal-singh-site-updated.zip`. Version 2 is from the same day.

## What the site is
A static, multi-page personal and venture site for Vishal Singh (Founder & Managing Director, V Hospitality Pvt. Ltd.).
It's plain HTML/CSS/JS with no build step. Live features use FormSubmit (email) and Firebase (accounts, chat, comments, likes, dashboard), switched on from `js/config.js`. See **SETUP-BACKEND.md**.

## Structure
| File | Purpose | Accent |
|---|---|---|
| index.html | Home: hero + 9 photo cards linking each page | gold |
| about.html | Biography in 14 chapters + career table | gold |
| accomplishments.html | Venture cards with filter chips | gold |
| pandora-city.html | 65-acre agri-tourism project: Overview / 5 Sub-Farms / Request a Stay / Blog (comments) | emerald |
| forever-fyre.html | 10-day festival: Overview / **Proposed** Lineup & Zones / Reserve Passes / Blog (comments), P&L | flame |
| experience.html | Portfolio of executed work, with filters | gold |
| talk2me.html + js/talk2me.js | Live member room: sign-up with email confirmation, private chat with Vishal, 6 open topic rooms, owner inbox | violet |
| gallery.html | 11 folders, 207 photos (thumbnails + full-size lightbox), comments per photo | gold |
| contribution.html | **Bookstore** (52 titles in 10 series from catalog.json — 14 out now, 38 coming soon; India: e-book/paperback/hardcover + cart; abroad: USD + Amazon links) + featured books with teasers, likes, viewpoints; 3 "Coming soon" books with Notify me | violet |
| bookstore.html | Bookstore: 52 titles in 10 series, India ₹ checkout / overseas Amazon $, filters | violet |
| checkout.html | Cart, buyer details, India delivery address, Razorpay payment | violet |
| order.html | Buyer's private order page (status, e-book downloads, tracking) — `?id=&k=` | violet |
| admin-orders.html | Owner: book orders, mark shipped, release pre-order e-books, CSV (password = ADMIN_PASSWORD) | violet |
| terms / privacy / refund-policy / shipping-policy .html | Policy pages required by Razorpay (footer links) | gold |
| library.html | Free resources (official/government links) + venture & channel links | gold |
| contact.html | Email, phones, WhatsApp, LinkedIn, live contact form (`?reason=forever` preselects a reason) | gold |
| admin.html | Owner Dashboard (noindex): requests with status, comments moderation, CSV export | gold |

Shared code:
- `js/config.js` — **the only settings file**: owner email, WhatsApp, form endpoint, UPI ID, payment links, Firebase config.
- `js/backend.js` — `VS.*` helpers: `submitRequest` (email + Firestore), `showResult`, `paymentBlock` (UPI QR, links), `mountComments`, `mountLike`, `lightbox`, `validate`, `toast`.
- `js/shell.js` — injects the header nav (`NAV`, with Story/Ventures dropdowns), the venture dock (hidden on phones), the footer and social links (`SOCIAL_LINKS`), and the scroll-reveal. **Edit nav/footer/social links here only.**
- `js/vendor/firebase.js` — the Firebase SDK v10.14.1 bundled locally (loaded only when Firebase is configured). `js/vendor/qrcode.js` — QR generator.
- `css/base.css` — design system "The Stage" plus V3 components (nav groups, notices, comments, payment box, lightbox).
- **Shop:** `catalog.json` (all book prices/status/Amazon links — single source of truth, read by both store and server), `js/shop.js` (cart, region, covers), `netlify/functions/*.mjs` (create-order, verify-payment, razorpay-webhook, order-status, download, admin-orders), `netlify/lib/shop.mjs` (pricing, Razorpay, storage in Netlify Blobs, e-book tokens, Brevo emails), `private/ebooks/` (PDFs, never public), `netlify.toml`, `package.json`. Setup: **SHOP-SETUP.md**.
- `firestore.rules` — database security rules (paste into Firebase). `firebase.json` — optional Firebase Hosting deploy.

Script order on interactive pages: `config.js` → `backend.js` → `shell.js` → page script.

Assets: `assets/<section>/...`, kebab-case with year. Large PNGs were converted to `.webp` (max 1800px). Gallery previews live in `assets/thumbs/` (720px WebP), and each gallery `<img>` has `data-full` pointing to the original. When adding a gallery photo, create its thumb too (any 720px WebP) or just use the original as `src`.

## Design system (keep consistent)
- Colours: `--stage #0B0D12` (bg), `--ivory #F5F1E8` (text), `--ivory-dim #B9B6AC`. Accents: `--gold #D4AF6A`, `--emerald #2E8B6E` (Pandora City), `--flame #E0562F` (Forever FYRE), `--violet #7A4FE0` (Talk2Me / Contribution).
- Type: Fraunces (headings, italics for emphasis) and Inter (body/UI), loaded by `<link>` in each page head.
- Patterns: `.eyebrow` label, blurred `.glow` in heroes, pill buttons (`.btn`, `.btn-solid`, `.btn-accent`), `.card`, `.reveal` fade-up, and `.notice ok/err/info` for form results.
- Paragraphs are justified on wide screens and left-aligned below 900px.

## Facts — source of truth
- Title: Founder & Managing Director, V Hospitality Pvt. Ltd.
- Company spelled **VRU Entertainment Pvt. Ltd.** (per the 2008 appointment letter). Vishal was CEO, Events Division.
- Event career began at 16 under the mentorship of **Showbiz** (1996–2007). The pre-2008 Filmfare / Miss India / Gold Expressions work is legitimate and stays as is.
- **Jacqueline Fernandez**, **Arijit Singh**, **St. Andrew's College**.
- Book prices: see catalog.json (USD = owner's Kindle/paperback list of 8 Nov 2026).
- Book series: **An Autobiography of God — The Trilogy** (as on the published covers; author credit on covers: Sanatani V). Vol. 1 is *I AM GOD*. Author credits follow each cover: "Sanatan Vishal Singh" (I AM GOD, Numerology Cheat Code), "Sanatan Guru Vishal Singh" (The Divine Code).
- "Bhayank" (the danger number) is spelled intentionally, as on the cover.
- Pandora City: 65 acres, **5 sub-farms** (Fruit Farm Retreat, Goat Farm, Dairy Farm, Adventure Park, Fish Farm Retreat). Forever FYRE runs across the Pandora City grounds, around the 20-acre orchard.
- ₹16L: "gross profit / month" for V Services, "monthly collections" for V Hospitality.
- Forever FYRE lineup = **proposed**, not confirmed.
- Contact: vsnonchalant@gmail.com · +91 83695 78225 · +91 91365 40798 · WhatsApp 918369578225.

## Open items
0. **Shop go-live:** Razorpay account + KYC, deploy on Netlify via GitHub, env vars, webhook (SHOP-SETUP.md). Add Amazon links per book in catalog.json. Upload e-book PDFs. Confirm proposed INR prices (USD final; INR from tier map) and which books/formats are "available" vs "preorder" (all set to preorder now). Book covers needed for 9 new titles (typographic covers shown meanwhile). GST on e-books — check with CA.
1. **Finances** (Pandora sub-farm models, FYRE P&L) are left as is, on the owner's instruction, for a later review. Known issues: Goat Farm profit (₹14.94 Cr) is higher than revenue (₹7.40 Cr); Fish Farm "~₹15 Cr" doesn't match 500 guests × ₹5,000 × 12 = ₹3.6 Cr.
2. Go live: host the site, activate FormSubmit, add UPI ID, connect Firebase (SETUP-BACKEND.md).
3. After the domain is known: make `og:image` an absolute URL in each page head.
4. Confirm the two Pandora City blog posts (12 Aug & 3 Jul 2026) reflect real events. Their images are concept layouts.
5. Privacy to consider: full date of birth (About), scanned marksheets (Gallery), parents named as landholders (Pandora City).
6. Talk2Me and Library hero cards on Home use an icon. Swap in photos when available.
7. Unused assets kept: 5 VRU birthday photos (`assets/experience/vru-birthday/*`), `portrait-passport.jpg`.

## Change log
- **2026-12-03 v28 — Books sold worldwide.** Each published ("Out now") book on the Bookstore shows copies sold = Amazon KDP lifetime units + 50 direct sales per book (Vishal sold 50 copies of each published book himself before moving sales to Amazon and this site). The total appears in the Bookstore heading and as "Total worldwide books sold" in every page's footer, with the note "Amazon + direct sales". KDP numbers of 3 Dec 2026 are built into api/_lib.mjs (AMAZON_SEED); a scheduled task re-reads KDP Reports in Vishal's Chrome and updates them with /api/stats?setsales=…&key=…. Direct sales: DIRECT_SALES in api/_lib.mjs.
- **2026-12-03 v29 — Direct book orders (India, prepaid, 20% off).** The Bookstore now lists the 18 books live on KDP with Amazon's dollar prices converted to ₹ (₹92.97/$). In India each book shows **Buy direct · 20% off**: a 4-step pop-up (js/book-order.js): books → delivery → UPI QR for the exact amount → UTR + screenshot → review → send. Vishal receives "BOOKSALE-WEBSITE — BK-… — ₹… — Name — PIN" (order, address, mobile, prices, MRP, discount) and "BOOKSALE-WEBSITE payment proof BK-…" (screenshot attached). Print copies are signed and delivered within 7 days; cash on delivery is not offered (buyers who want it use Amazon). Outside India: Amazon links only, all 3 formats. eBooks: Amazon only for 90 days after KDP publishing (catalog formats.ebook.kdpPublished / directFrom); after that they are sold directly at 20% off only when formats.ebook.kdpSelect is set to false (the title must first leave KDP Select, which makes the eBook exclusive to Amazon). eBook files are emailed by Vishal by hand; they are never uploaded to the site. Discount: catalog.directOffer.discount. Shipping and refund policies updated. Scheduled "Book-order agent" emails a "Dispatch check" (verify UTR, packing list, shipping label, WhatsApp text) for each new order to vsnonchalant@gmail.com only.
- **2026-12-03 v30 — eBooks on Amazon only.** Decision: all eBooks stay in KDP Select (auto-renew on), so the website never sells eBooks directly; every Kindle button goes to Amazon (catalog.directOffer.ebookDirect = false; to turn direct eBook sales on later, the title must first leave KDP Select, then set it to true). Direct orders remain paperback and hardcover only, India only, prepaid, 20% off. Siddhi Kosh Volumes 1–4 each count 50 direct sales (DIRECT_SALES in api/_lib.mjs). On KDP, Siddhi Kosh Volumes 3 and 4 were added to the SIDDHI KOSH series as Books 3 and 4 (Amazon can take up to 72 hours to show it).
- **2026-12-03 v31 — Direct-order discount raised to 40%.** Paperbacks and hardcovers ordered directly (India, prepaid) now cost 40% less than the Amazon price, e.g. ₹1,699 → ₹1,019, hardcover ₹2,549 → ₹1,529. Change it in catalog.json → directOffer.discount (0.40), then run netlify/build_books.py. Shipping and refund policies updated.
- **2026-12-03 v32 — Report format made mandatory.** Every report now carries the Sanatani V and Nonchalant logos at 1.5 × 1.5 cm on the cover and the final page (numerology-engine/assets/logo-1.png = Sanatani V, logo-2.png = Nonchalant; the old VS and Divine Code marks are kept as legacy-logo-*.png). Both playbooks add the Life Blueprint detailing standard (all requested language editions in full plus a combined PDF, Vedic chart via Swiss Ephemeris, Lal Kitab 43-day cycles, month-by-month forecast with credited summaries of well-known astrologers, sourced career figures), safe-remedy rules, and the SANATANI V (Vishal R Singh) sign-off. The renderer keeps Hindi and other Indian-script labels unspaced so letters do not break.
- **2026-12-03 v33 — Pay by card (Razorpay).** The Numerology booking review and the Bookstore order pop-up now show "Pay ₹… by card, UPI or netbanking" above the UPI QR code. It opens Razorpay Checkout (Indian cards now; international cards once Razorpay approves them). The price is computed on the server in api/pay.mjs (numerology packages, add-ons and the 20% launch offer; books from catalog.json with the direct-order discount) and the payment is verified on the server with Razorpay's signature; the booking/order email is then sent automatically with "PAID ONLINE" and the Razorpay payment ID, no screenshot. Needs Vercel environment variables RAZORPAY_KEY_ID (rzp_live_U7WUXNtGrEkAH1) and RAZORPAY_KEY_SECRET (never in the repo); without the secret the button stays hidden and UPI works as before. If numerology prices change in numerology.html, change them in api/pay.mjs too. Refund and shipping policies mention card payments.
- **2026-12-03 v34 — Numerology double discount fixed.** The listed numerology prices are already the 20%-off launch prices, but the booking total took another 20% off. OFFER is now 0 in numerology.html and api/pay.mjs, so clients pay exactly the listed price (e.g. Complete Life Report ₹1,499). The launch-offer banner, pill and FAQ now say the prices already include 20% off. Bookstore checked: the 40% direct discount is applied once to the Amazon price (₹1,699 → ₹1,019), on the page and at card checkout.
- **2026-12-03 v35 — Life Blueprint is the default reading.** The Numerology booking form now opens with "Life Blueprint — ₹6,999" selected (was Complete Life Report — ₹1,499). Links such as numerology.html#book-life still open with that package chosen. Change the default in numerology.html: `choosePkg('blueprint', false)`.
- **2026-12-03 v36 — Struck-through regular prices.** Every numerology package and add-on now shows its regular price struck through next to the price charged, with "20% off · launch price" (regular = price ÷ 0.8, e.g. ~~₹1,874~~ ₹1,499; add-ons ~~₹374~~ ₹299, ~~₹624~~ ₹499, ~~₹2,499~~ ₹1,999). Also in the dropdown, the comparison table and the totals box, which adds a "You save" line. The Life Blueprint keeps ~~₹7,897~~ ₹6,999 (bundle saving ₹898). Amounts charged are unchanged.
- **2026-12-06 v37 — Teaser videos on Bookstore covers.** Books with a `teaser` in catalog.json (The Divine Code, Autobiography of God Vol 1, Numerology Cheat Code, The Black Book of Truth) play their teaser silently over the cover on mouse-over and stop when the mouse leaves. A "▶ Teaser" button on those covers plays it with sound and controls (for phones and keyboards); press again to stop. Videos load only when someone hovers or taps. To add a teaser to another book, put the MP4 in assets/contribution/ and set `"teaser": "assets/contribution/<file>.mp4"` on the book in catalog.json, then run netlify/build_books.py.
- **2026-12-06 v38 — Shared teasers by series (for now).** The Complete Science of Numerology Vol 1–5 use `numerology-cheat-code-teaser.mp4`; The Divine Code: Graphic Edition uses `divine-code-teaser.mp4`; every Autobiography of God book, English and Hindi (Vol 2, Vol 3, ईश्वर की आत्मकथा 1–3), uses `i-am-god-teaser.mp4`. Books that have their own teaser keep it (Numerology Cheat Code, The Black Book of Truth). To give a book its own teaser later, change its `teaser` path in catalog.json and run netlify/build_books.py.
- **2026-12-06 v40 — Pictures fitted to their frames.** New images in `assets/framed/` show each original whole, centred on a blurred copy of itself (originals kept, lightbox links still open them): I AM GOD cover (Accomplishments + Home), 1997 "Adrian sets new record" clipping (Accomplishments + Home), HCL frontline certificate (Accomplishments + Experience), 15 VRU event/birthday slides (Experience; Filmfare also on Home), Numerology Cheat Code cover at 2:3 (Bookstore + Contribution, via catalog.json). Home "About Me" card: `portrait-jacket.png` was a fully transparent (blank) file, replaced by `framed/about-portrait-wide.webp` (round portrait on navy/gold). Tipsy Monkee guest photo (Accomplishments + Experience) now crops to show the bar sign (object-position 28%).
- **2026-12-06 v41 — Owner picks.** Home "Certificates" card and the Accomplishments athletics card now show only the Times of India "Vishal dazzles" clipping (3 Nov 1996), cut from the lower half of the 1997 clipping: `framed/vishal-dazzles-1996-wide.webp`. Home "About Me" card now uses the owner's team photo outside the cinema: `assets/about-me-and-team.webp` (`framed/about-portrait-wide.webp` kept, unused).
- **2026-12-06 v42 — Resume 2026, brand media, contact handles, ShopIndia/GenXMall, Daily Wisdom.**
- **2026-12-06 v43 — Bookstore teasers use the Contribution pattern.** Covers with a `teaser`: mouse-over plays a silent preview with the round ▶ button and "Play teaser" label; click, tap or Enter opens the same pop-up (PiP-style) player with sound as contribution.html (Esc / ✕ / outside click closes). The old "▶ Teaser" badge is gone.
- **2026-12-06 v44 — Menu.** Story ▾ now holds About Me, Accomplishments, Experience & Work, Certificates, Contribution and Library. ShopIndia and GenXMall are top-level menu items (no longer under Ventures). Main menu: Home · Story ▾ · Ventures ▾ · Talk2Me ▾ · Bookstore · Numerology · ShopIndia · GenXMall · Contact. Edit in js/shell.js (NAV).
- **2026-12-06 v45 — Contact poster placement.** The Awakening poster now sits below the "Every handle, in one place" links, centred (max 620px wide) with a "Share the poster" label and the download button under it, on all screen sizes.
- **2026-12-06 v46 — First ShopIndia listing: Škoda Superb 1.8 TSI, ₹2,75,000.** Section `#skoda-superb` on shopindia.html: 8 photos (number plates blurred, incl. a background car) + interior video (rotated upright) in `assets/listings/skoda-superb/`, key facts, Owner's note, WhatsApp/call buttons, spec table (manufacturer figures for the 2nd-gen 1.8 TSI MT from CarDekho/CarTrade/CarWale; year, km and owners shown as "On request"). Q&A thread: API `api/listing.mjs` + `js/listing.js` (Upstash `vs:listing:*`). Name + comment are public; phone/email are private — shown only in owner mode (same password/session as Daily Wisdom) and emailed to the owner via FormSubmit. Owner can reply ("Owner" badge) and delete. To add another listing: add its id to LISTINGS in api/listing.mjs and copy the section with a new id.
- **2026-12-06 v47 — Two more ShopIndia listings + listings strip.** `#benelli-tnt-600i-2015` (₹3,75,000; 2015, mint, black) and `#bose-321-gs-series-2` (₹20,000; GS Series II with Bluetooth dongle), each with gallery, key facts, Owner's note, spec table (sources named under it), WhatsApp/call and its own Q&A (private phone/email). Their photos are **representative** model photos linked from evo India / Autocar India (Benelli) and Bose/Abt (Bose), each labelled "Representative image — not the actual item" with credit; if a site blocks a photo, its thumbnail drops out and, if none load, "Photos on request" shows. Replace with the owner's own photos when available (save under assets/listings/<id>/ and change the src/data-src). js/listing.js now handles any number of `[data-gallery]` and `[data-qa]` blocks; owner sign-in once unlocks all threads. api/listing.mjs LISTINGS has all three ids.
- **2026-12-06 v48 — ShopIndia is a marketplace.**
  - `shopindia.html`: search (text + city), 12 category tiles with counts, **Sponsored** row (the owner's items), all-listings grid with category / condition / price filters and sorting, "Sell an item" form (up to 5 photos, shrunk in the browser to ≤1280 px JPEG), How-it-works and ShopIndia rules (banned items, safety tips), new-listing alerts form, and owner mode at the bottom (Owner link; same password as Daily Wisdom).
  - Visitors' items are saved as **pending** and emailed to the owner; nothing is public until approved. Owner mode lists pending first with Approve / Reject, and for live items View, Mark sold / Not sold, Make / Remove Sponsored, Renew (after 60 days) and Delete. In owner mode the sell form publishes straight away as Sponsored.
  - `shopindia-item.html?id=…`: gallery (+ video), price, key facts, Owner's note, description, spec tables, WhatsApp / call buttons (the seller's own number if they chose to show it, otherwise ShopIndia relays), safety line, Report link, questions thread (buyer phone/email private), and More on ShopIndia.
  - Data: built-in Sponsored items (Superb, Benelli, Bose) live in `js/shop-data.js` (add new ones there + `STATIC_IDS` in api/listing.mjs). Visitor and owner-posted items: `api/market.mjs` (Upstash `vs:mkt:items`, photos `vs:mkt:img:<id>`, served at `/api/market?img=<id>&n=<0-4>`). Old links like shopindia.html#skoda-superb open the item page. Styles: `css/shop.css`; scripts: `js/shopindia.js`, `js/shop-item.js`, `js/listing.js` (now `VSListing.init`).
  - Experience: new "Film, OTT & TV" filter and section (2017–present, freelance with Mr. Shahid Khan): vertical series (Kuku TV, Story TV, Quick TV, Viral O, Zee Bullets), Bajao (Jio Studios), Thinkink/Jio web series, Crime Patrol & Crime Alert, Gunah (FWF), line-production craft. About: two new career-table rows, target roles and relocation (UAE, UK, US, Canada) per resume.
  - Brand media in `assets/brand/`: Sanatani V emblem in the header on every page; home "Presented by Sanatani V · with Nonchalant" band with both logo intros (cropped to 820×720 from x=230 to drop the watermark, muted, play only when on screen); Nonchalant cover on the home Daily Wisdom card; Divine Code Life Blueprint card above the Numerology packages (tap = choose Blueprint); round portrait + downloadable Awakening poster on Contact.
  - Contact: official +91 91365 40798 / personal +91 83695 78225 (both WhatsApp), alternate email p.svishal@gmail.com, "Every handle, in one place" grid (2× Facebook, 2× Instagram, YouTube, X, LinkedIn, 3 Amazon author pages, site pages, WhatsApp). Footer adds X and WhatsApp icons.
  - New pages `shopindia.html`, `genxmall.html` (coming soon + early-list form → email). In nav under Ventures, footer, home cards, sitemap, visitor stats.
  - Daily Wisdom on `talk2me.html#wisdom` (nav: Talk2Me ▸ Daily Wisdom). API `api/wisdom.mjs`, page script `js/wisdom.js`, stored in Upstash (`vs:wisdom:*`). Visitors comment and reply with just a name (honeypot, max 1 link, 6 comments/min and 60/day per visitor). Owner mode: "Owner" link at the bottom of the section, password = Vercel setting WISDOM_KEY (falls back to STATS_KEY); kept only in that browser. Owner can publish/edit/delete notes (title, text, date, image, links to the same post on each platform), reply as "Author", delete any comment (its replies go with it). Until the first note is published the page shows the Awakening note as a placeholder.
- **2026-12-06 v49 — Top Brands: open monthly bidding (`top-brands.html`).**
  - 3 paid "Top Brand" spots per ShopIndia category for one calendar month. Bids placed during a month are for the next month; bidding closes 11:59 pm IST on the last day. Open bids: everyone sees business + amount. Highest total paid = #1; tie → whoever reached the amount first. Minimum first bid ₹999; raise any time before the close with ₹100+ using the BD-… reference. A new bid never changes the current month's order. Any business can bid; owner can hide/delete.
  - Payment: Razorpay (api/pay.mjs kind "bid", ref BD-…). api/bids.mjs re-checks every payment with Razorpay (status, INR, our reference) and uses each payment ID once. Payments below ₹999 are recorded as "orphans" for refund.
  - Page: countdown, this month's Top Brands, open leaderboard per category with "bid ₹X for #1 / top 3" hints, bid form (logo optional, 320×320), Raise my bid, rules, "How ShopIndia ranks" (ranking disclosure for the E-Commerce Amendment Rules 2026, in force 1 Jan 2027). Owner mode (same password): all bids with contact + payment IDs, Hide/Show, Mark refunded, Delete, and a **Refunds due** list (bids outside the top 3 once their month starts, hidden bids, under-minimum payments). Refunds are done by hand in the Razorpay Dashboard.
  - ShopIndia shows the live Top Brands strip above Sponsored (top 3 of the chosen category, or each category's #1), labelled "Sponsored · Paid placement". Menu: ShopIndia ▾ (Buy & sell · Top Brands). Storage: Upstash `vs:bids:<YYYY-MM>`, `vs:bids:logo:*`, `vs:bids:ref:*`, `vs:bids:pay:*`, `vs:bids:orphans`.
- **2026-12-06 v50 — Top Brands: UPI QR payments with UTR + screenshot (temporary, like books/numerology).**
  - Bid form asks "How do you want to pay?": **UPI QR** (default; uses the numerologyUpi accounts in js/config.js, QR pre-filled with the exact amount and BD- reference) or Razorpay (shown only when RAZORPAY_KEY_SECRET is set). Raises work the same way.
  - UPI: payer enters the UTR and uploads the success screenshot. `js/upi-proof.js` reads the screenshot (Tesseract.js from jsDelivr, in the browser) and compares UTR + amount: 🟢 green = both match and not pending/failed · 🟠 orange = pending/processing or unreadable · 🔴 red = UTR/amount mismatch or failed/cancelled. Red lets the payer correct or "Submit anyway".
  - Saved as a **pending** payment (screenshot stored privately, `vs:bids:shot:*`; each UTR usable once, freed again if rejected). Only **approved** payments count towards a bid's total and rank; pending bids show publicly as "Payment being checked".
  - Owner email (FormSubmit) for every UPI bid/raise with the flag in the subject (🟢/🟠/🔴), UTR typed vs found, amount found, app and account.
  - Owner mode (top-brands.html, bottom): "UPI payments to check" — View screenshot & check (re-reads it on the owner's device: the owner check is the one to trust, the bidder's is shown too), **Approve: money received** / **Reject**. Approving recalculates the ranking for the bidding month (the live month never changes) and posts a public **Latest bid updates** notice ("X bid ₹Y in Cars for January 2027 — now #1"). Refunds for UPI bids are sent back by UPI by the owner.
- **2026-12-06 v51 — Top Brands: Top 10 per category, 52 categories, Top Books, main menu.**
  - Main menu: … ShopIndia · GenXMall · **Top Brands** · Contact (ShopIndia is a plain link again).
  - Categories (`BID_GROUPS` in js/shop-data.js, same ids in `CATS` in api/bids.mjs): Books & Authors (**Top Books**, Publishers & Bookstores), Food & Dining (Restaurants, Family Dining, Tandoor & North Indian, Pure Veg & Satvik Food, Cafés & Bakeries, Sweets & Mithai, Catering, Cloud Kitchens & Tiffin), Clubs, Events & Weddings, Spiritual & Satvik (Rudraksh & Gemstones, Satvik Living, Pooja Samagri, Astrology & Numerology, Yoga, Ayurveda, Vastu, Pilgrimage), Stay & Travel, Health & Beauty, Home/Work/Services, Shopping (the 12 marketplace categories + Jewellery).
  - Each category shows a **Top 10**: #1 is the house brand **Sanatani V** ("Featured · our own brand"; in Top Books it shows all of Vishal's books on sale from catalog.json, linking to the Bookstore); **#2–#10 are the 9 paid spots** (API `SLOTS = 9`, `HOUSE_SPOTS = 1`, field `pos` = showcase position). Empty spots show "Your brand here" + **Bid for this spot** (pre-fills category and ₹999). Rules, refunds ("don't make the Top 10") and the "How ShopIndia ranks" note updated. No third-party brand names are shown unless that business has actually bid.
- **2026-12-06 v52 — Menu: "Shop" dropdown.** Main menu is now Home · Story▾ · Ventures▾ · Talk2Me▾ · Bookstore · Numerology · **Shop▾ (ShopIndia, GenXMall)** · **Top Brands** · Contact. Footer links unchanged.
- **2026-12-06 v53 — Top Brands: outbid instantly + live page.**
  - Rule change (api/bids.mjs): bids now count for the CURRENT month (`biddingPeriod = livePeriod`). The Top 10 re-orders the moment a payment is confirmed (card: at once; UPI: when the owner approves). Month resets at 00:00 IST on the 1st. Refund if not in the Top 10 when the month ends (owner panel lists last month's refunds).
  - Feed entries now carry `from` (old spot) and `passed` (businesses overtaken): "X raised to ₹5,499 and took #2 (up from #5), ahead of Y, Z".
  - Page: "Live bidding · outbid instantly" badge, scrolling ticker (real confirmed bids + open spots), stats strip (categories, paid spots, spots open, bids this month, highest bid, time left), all-53-categories grid with 10 pips per category (purple #1, orange taken, grey open), auto-refresh every 30 s. All numbers are real; no sample bidders are shown.
- **2026-12-06 v54 — Top Brands campaign files.** assets/campaign/: f1–f9 feed posts (1080×1350 JPEG), s1–s3 stories (1080×1920), r1-reel.mp4 (22 s, 9:16: Sanatani V intro → 3 slides → Nonchalant outro). Public so Instagram can fetch them, e.g. https://vsofficial.vercel.app/assets/campaign/f1-launch.jpg. No page links to them.
- **2026-12-06 v55 — WhatsApp approval alerts.** `waAlert()` in api/_lib.mjs sends a WhatsApp message to the owner through CallMeBot (free) when: a UPI bid or raise is waiting for approval (with flag + link to top-brands.html#owner), a card bid/raise is confirmed, or a new ShopIndia listing is waiting (link to shopindia.html#owner). Needs Vercel env `CALLMEBOT_KEY` (owner gets it by messaging CallMeBot once from 9136540798); optional `OWNER_WHATSAPP` (default 919136540798). Without the key nothing is sent and everything else works as before.
- **2026-12-08 v56 — Live Demos page (live-demos.html), in the main menu before Contact.**
  - Demos are listed in js/demos-data.js (title, link, specs, tools, price, booking advance, delivery, card screenshot in assets/demos/). Each needs "demo-<id>" in STATIC_IDS in api/listing.mjs for its comment thread.
  - Flip cards: tap 1 flips slowly (1.4 s) to a live preview (iframe of the page, scaled); tap 2 flips back and opens the site in its own popup window; closing it brings the visitor back to that demo. External sites that block framing show a blank preview: give those a screenshot instead.
  - Orders: form → UPI QR (same dialog as Top Brands: UTR + screenshot + green/orange/red check) → api/demos.mjs saves it as pending, emails the owner (FormSubmit, subject "LIVE DEMOS order — LD-…") and sends a WhatsApp alert (CallMeBot, if set up). Public counter = all orders not rejected. Owner mode (#owner, same password): view screenshot, mark paid, reject, delete.
  - WhatsApp chat buttons (hero, every card, floating "Live chat") → +91 83695 78225 (SITE_CONFIG.whatsapp).
  - Also fixed the old "top 3 slots" description on top-brands.html.
- **2026-12-08 v57 — Live Demos rebuilt around packages (owner-approved pricing).**
  - js/demos-data.js now also holds LD_PACKAGES (6 packages: Starter ₹6,999 · AI-Ready ₹12,999 "Most popular" · Smart Automation ₹19,999 · AI Store–UPI ₹24,999 · Complete E-commerce ₹44,999 · AI Concierge ₹99,999+), LD_ADDONS (15), LD_AMC (care plans ₹499/999/1,999 a month), LD_EXPRESS (+25%) and LD_ADVANCE (30%). Prices before GST, about 30% under market. Each demo's `pkg` sets its rate card.
  - Page order: hero (from-price, counts, free 24-hr mockup on WhatsApp) → package cards → instant quote calculator (package + add-ons + express + care plan + referral → total and 30% advance → UPI order) → demos (live flip frame left, specs/tools/rate card right) → add-ons table, care plans, refer & save (₹500 off both), Top Brands cross-sell → "How it works & our promises" (support within 4 working hours, 2 free changes/month for 3 months, no hidden costs, GST extra) → owner panel.
  - Orders from the quote save the full breakdown (quote lines, care plan, referral, delivery) in the order details.
- **2026-12-03 v27 — Counter visibility fix.** A browser session that began before storage was switched on was never counted as a visit, which hid the footer strip. Visits are now marked counted only after the server confirms, the strip shows whenever page views exist, and stats.js is loaded as `js/stats.js?v=27` so browsers fetch the new file.
- **2026-12-03 v26 — Full reports only.** The numerology counter now shows full personal reports only (free Moolank checks appear only in the daily email). A nightly scheduled task counts every "Report ready" email, so reports from any chat are included.
- **2026-12-03 v25 — Counters on every page.** Footer strip now shows site visits and views of the current page; Numerology hero shows reports generated and visits to the page; Bookstore hero shows bookstore and website visits. All-time views per page are kept (`vs:pv:all`); the daily email adds numerology and bookstore totals. Report agent counts each report after emailing it (PLAYBOOK step 7). Vercel settings STATS_KEY, REPORTS_STARTING_COUNT=19 and REPORT_EMAIL set; storage (Upstash) still to be connected.
- **2026-12-02 v24** — Visitor counter in every footer, time-on-page tracking, "reports generated" counter on the numerology page (free readings + Claude reports), daily website report email at 7 am IST. New `api/` functions and `js/stats.js`; setup in **COUNTERS-SETUP.md** (needs free Upstash Redis on Vercel).
- **2026-11-27 v23 — LinkedIn facts carried across the site.** Pandora City is 48.5 acres in Thane, Maharashtra, founded March 2025 and on hold awaiting investors, on the Pandora City, home, Contact, Forever Fyre and Certificates pages. Autobiography of God is described as a series (not a trilogy) on About, Accomplishments, Talk2Me, Contribution and the book data; Volume 3 stays listed as coming soon. Certificates: "A decade of good nights" became "Seven years".
- **2026-11-27 v22 — Dates and facts aligned with LinkedIn.** On About Me, Accomplishments and Experience & Work: Pandora City is now 48.5 acres, Thane, since March 2025, on hold; V Hospitality Jan 2025 – Jan 2026; Tipsy Monkee Jan 2015 – Apr 2022; Mangal Murti 2006–2008, Dubai; RSG Infotech 1999–2000, Davar's 2000–2001, Tech Hunt 2001–2002; V Services to March 2025; books 16 published / 50 written, Autobiography of God as two volumes. Athletics, the AI certificate and film names were kept as they were, by request.
- **2026-11-27 v21 — LinkedIn details added.** About Me, Accomplishments and Experience & Work gained new content from Vishal's LinkedIn profile (27 Nov 2026): headline, stats, MBA, GNIIT/WinUnix, athletics records, Fuel Pump and the 1.5-lakh guest database, Pandora City funding case, Forever Fyre plan, 50 books, AI certifications and projects, and a new "Now" chapter. Additions only; nothing existing was removed or changed.
- **2026-11-27 v20 — Gallery renamed Certificates.** The page is now called Certificates in the menu, footer, home-page card, page title and heading. The address stays gallery.html so existing links keep working.
- **2026-11-26 v19 — Mandatory report branding.** Every report PDF now carries both brand logos (numerology-engine/assets/logo-1.png and logo-2.png, small and square) on the cover and on a last page with credits, the disclaimer and the MRP (package price; a second box shows the price paid when a launch offer applies). The renderer refuses to build a report without them. PLAYBOOK.md also covers Lal Kitab requests, relationship-reunion requests and jobs-abroad questions.
- **2026-11-22 v18 — Pay by UPI before submitting.** The review screen now has a payment step: a UPI QR with the exact amount and booking reference (first account in `numerologyUpi` in js/config.js), both UPI IDs with copy buttons, Vishal's own QR codes (assets/payments/), and required fields for the UPI transaction ID, the app used, the account paid and a payment screenshot. Two emails per booking: "Numerology booking NM-…" (all details + payment fields) and "Payment proof NM-…" (screenshot attached, sent as a normal form post; `payment-received.html` is the page it returns to). The report agent lists the payment in its email and reminds Vishal to verify it before sharing.
- **2026-11-22 v17 — More languages and "add another".** Report language: choose up to two of English, Hindi, Marathi, Gujarati, Bengali, Punjabi, Tamil, Telugu, Kannada (call language English or Hindi). Relationship status: Married, Engaged / in a relationship, Unmarried, Divorced, Separated, Widowed, Prefer not to say; partner details only for the first two. Mobiles, homes/property (flat, building, floor) and vehicles (registration, type) have "+ Add another". Report engine: fonts and labels for all nine languages; handles several homes, vehicles and mobiles. Fixed: hidden form rows (call details, partner) were showing.
- **2026-11-22 v16 — Relationship status.** Life Blueprint and the couple add-on now ask for relationship status; partner details are asked (and required) only for Married, Engaged or In a relationship. Report engine reads mobile and vehicle numbers separated by spaces, ignores "Divorced"/"Single" typed as a partner, and the playbook covers single, divorced and widowed clients.
- **2026-11-22 v15 — Complete bookings, review step, report agent, email change, AutoSync v2.**
  - All site email now goes to **vsnonchalant@gmail.com** (forms, contact page, policies, shop settings). FormSubmit sends a one-time "Activate form" email to the new address — click it once.
  - Numerology booking form: extra fields (Both languages, questions, name-correction details, co-founders, baby gender and parents). After "Review my details" the visitor sees everything, can go back to edit, and only "Confirm and send" sends it. The email (and the WhatsApp/email fallback) carries every detail plus a "Booking data (for the report agent)" JSON block.
  - `numerology-engine/` (not published on the site): numerology calculator (`engine/numerology.py`), report renderer (`engine/render.py`, PDF with cover, contents and summary card, English and Hindi), arithmetic checker (`engine/check.py`) and the agent's instructions (`PLAYBOOK.md`). A scheduled Claude task reads new bookings in vsnonchalant@gmail.com, writes the report for the package booked, checks it and emails the PDF to vsnonchalant@gmail.com for Vishal to share after payment.
  - AutoSync v2 (in the Vishalsinghofficial folder): starts with Windows, retries failed uploads every minute, merges GitHub changes, and unpacks zips dropped into `Drop-Updates`.
- **2026-11-22 v14 — Numerology readings page.**
  - New `numerology.html` (menu: Numerology, after Bookstore): The Divine Code Numerology brand, free calculator (Moolank, Bhagyank, Chaldean name number, Personal Year 2027), "Which number are you?" grid.
  - 6 packages from the price list (Snapshot ₹499, Complete Life Report ₹1,499, Name Correction ₹2,499, 1:1 Consultation ₹3,100, Business & Brand ₹5,100, Life Blueprint ₹6,999 vs ₹7,897) and 4 add-ons (mobile ₹299, house/vehicle ₹499, couple ₹1,999, baby name ₹1,999). Prices, items and samples live in the `PKGS`, `ADDONS` and `SAMPLES` lists at the bottom of the page.
  - Launch offer 20% (first 50 clients) applied in the total, except Life Blueprint. Switch off with `const OFFER = 0` in numerology.html.
  - "Sample report" pop-up for every package (fictional client Priya Sharma, from the Life Blueprint template) and a 12-section "What's inside each reading" table.
  - Booking form follows the Life Blueprint intake form, with extra sections shown only when needed (partner, mobiles, house/vehicle, business, baby). Requests are emailed via FormSubmit with reference NM-…; payment link sent manually (or set `paymentLinks.consult` / `upiId` in js/config.js).
  - WhatsApp on this page uses `numerologyWhatsapp` (+91 91365 40798) from js/config.js.
  - Menu collapses into the Menu button below 1180px wide (10 items no longer fit).
- **2026-11-21 v13 — Vercel hosting.**
  - The live site is vsofficial.vercel.app (printed on the book covers), auto-deployed from the GitHub repo psvishal-afk/vishalsingh.com.
  - Added `vercel.json` (security headers; /private and /netlify blocked), `.vercelignore` (private/, netlify/, *.md, config files are never uploaded or served), `.gitignore` (e-book files are never committed) and `404.html`.
  - og:image is now an absolute URL. Two zips: **for-vercel** (no e-books — upload this to GitHub) and **master** (with e-books — keep private).
  - Note: the payment server (netlify/functions) runs on Netlify. On Vercel, the shop stays off until it is ported to Vercel Functions + Vercel Blob, or the site moves to Netlify.
- **2026-11-21 v12** — Website selling switched **off** until the payment gateway is set up: `"shopOpen": false` in catalog.json. While off, the Bookstore shows Amazon buttons only (Kindle on Amazon.in for India) with "Buying on this website opens soon", checkout is closed, and the server refuses orders and downloads. Contribution rows have "Buy on Amazon" (Kindle page) plus an "All formats" link. To switch on: set it to true and redeploy (SHOP-SETUP.md, Step 6).
- **2026-11-21 v11 — Bookstore gets its own page.**
  - bookstore.html holds the store (menu: Contribution → Bookstore). contribution.html is the reading room again: all 52 books in the original row style, published first (A–Z), then coming soon.
  - Contribution rows are plain HTML generated from catalog.json by `netlify/build_books.py`, which also writes `js/catalog-data.js` so the Bookstore works when opened from disk. Run the script after editing catalog.json; Netlify runs it on every deploy.
  - Links that pointed to the old store (Accomplishments, Library, checkout) now go to bookstore.html.
- **2026-11-21 v10** — Autobiography of God Vol. 2 EPUB corrected: its title (metadata, title page, contents, cover page) said "Volume I: I AM GOD" and now says "Volume II: Living with Yin & Yang". Nothing else changed; it passes EPUBCheck 5.1.0 with 0 errors and 0 warnings. The corrected copy was given to the owner for re-upload to KDP.
- **2026-11-21 v9 — Featured section covers every book.**
  - "Featured · teasers & reader viewpoints" is now generated from catalog.json: all 52 titles, published first (A–Z), then coming soon (A–Z).
  - Each row shows the Kindle cover, title, author (from the EPUB metadata), a description taken from the back cover, buy/notify, likes and reader viewpoints.
  - The 4 teaser videos play in one shared player. Likes and viewpoints load as rows scroll into view.
  - Comment and like keys are unchanged (`book-<id>`), so existing viewpoints carry over.
- **2026-11-21 v8 — Real books installed** (from the owner's PublishedBooks archive).
  - Covers: 42, one per format for each of the 14 published titles. Kindle covers taken as supplied; paperback and hardcover fronts cut from the KDP full-wrap PDFs. Stored in assets/covers/.
  - E-books: 28 files in private/ebooks/ (Kindle EPUB, plus the paperback interior as PDF), declared in `formats.ebook.files`.
  - Storage: files are uploaded to Netlify's private blob storage at deploy (build command in netlify.toml), not bundled into the function (50 MB function limit).
  - Featured rows, Home, Accomplishments and About now use the published covers and the "An Autobiography of God — The Trilogy" wording.
- **2026-11-21 v7** — Per-format covers (`formats.<fmt>.cover`, images in assets/covers/). The card cover follows the chosen format; abroad, it follows the hovered Amazon button. E-books accepted as PDF or EPUB; download filename falls back to the book id for Hindi titles. Payment lock re-tested: unpaid / closed / forged / guessed / refunded all get no file; no book files are public.
- **2026-11-21 v6 — Full book catalogue (52 titles).**
  - 14 titles published on Amazon KDP (from the owner's collection report): live Amazon buttons built from each ASIN (amazon.com/dp/ASIN), USD prices exactly as on KDP, and website checkout for India.
  - 36 new titles marked Coming soon, with Notify me. The 2 earlier coming-soon titles (Numerology Cheat Code, Black Book of Truth) are kept.
  - Store grouped into 10 series, with Out now / Coming soon and series filters.
  - Hindi titles reconstructed from a garbled copy, shown with a Devanagari font. Featured I AM GOD now "Out now".
  - New INR tiers: $9.99→₹449, $24.99→₹999.
  - To confirm: book 10 (Autobiography of God Vol. 2) ASIN order, the Hindi titles, and the INR prices.
- **2026-11-08 v5** — Final prices locked (owner's Amazon Kindle/paperback/hardcover rates); titles updated to "The Divine Code Masterbook" and "CSN-Numerology Vol. 1–5"; INR prices from one tier map (see catalog.json).
- **2026-11-08 v4** — Hardcover added for all 10 books.
  - On the site (India): proposed price = paperback + ₹400. Ships like a paperback.
  - Abroad (Amazon): proposed price = paperback + $9, with a hardcover Amazon button.
  - Amazon buttons for Kindle, paperback and hardcover show "coming to Amazon" until links are pasted into catalog.json.
- **2026-11-08 v3 — Bookstore & payments.**
  - Catalogue:
    - 10 books with your USD Kindle/paperback prices.
    - Proposed INR prices: e-books ₹199–499, paperbacks ₹499–1,299.
  - Buying:
    - India checkout via Razorpay (server-side pricing, signature check plus payment look-up, webhook backup).
    - E-books delivered through private 5-use links; paperbacks shipped within India (₹80, free from ₹999).
    - Pre-orders, with release to buyers on launch day.
    - Overseas visitors sent to Amazon.
  - Owner and policies:
    - Owner Book Orders screen.
    - Terms, Privacy, Refund and Shipping pages.
  - Contribution page:
    - Pre-book forms replaced with Buy / Notify me.
- **2026-11-08 v2** —
  - Content and facts:
    - Fixed facts and spellings: Fernandez, Arijit, VRU Entertainment, St. Andrew's, title.
    - Added the Showbiz mentorship to About (Chapter 7 and the career table) and the Experience intro.
    - Pandora count aligned to 5 sub-farms. Triseries naming aligned to the book cover.
    - Removed fake comments, likes and the sample chat.
    - Hid 199 empty gallery notes and the two empty folders. Filled the Library with real resources.
    - Replaced all image placeholders with real photos or typographic panels.
    - Book descriptions written from the covers. FYRE lineup marked proposed.
  - Live features:
    - Every form is live (email + database).
    - UPI and payment-link payments.
    - Real Talk2Me with accounts and chat.
    - Live comments and likes.
    - Owner Dashboard.
  - Navigation and design:
    - Nav grouped into Story and Ventures dropdowns.
    - Dock hidden on phones. Readable left-aligned text on mobile.
    - Home preview frames now photo cards (no fake videos or alerts).
  - Speed and sharing:
    - Images 74 MB → 35 MB; gallery loads about 8 MB of previews lazily.
    - Teaser videos 43 MB → 12 MB.
    - Added SEO description, social preview image and favicon to every page.
- 2026-11-08 v1 — Baseline imported. No changes.
