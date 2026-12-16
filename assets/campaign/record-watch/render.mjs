// Record Watch weekly post: draws this week's poster + story with the live book count and writes the caption.
// Run from the repository root:  NODE_PATH=$(npm root -g) node assets/campaign/record-watch/render.mjs /mnt/user-data/outputs/record-watch
// Output: poster.jpg (1080x1350), story.jpg (1080x1920), caption.txt (with hashtags), whatsapp.txt (no hashtags), data.json
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { pathToFileURL } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch (e) { ({ chromium } = await import("playwright")); }

const DIR = path.dirname(new URL(import.meta.url).pathname), ROOT = path.resolve(DIR, "../../..");
const OUT = path.resolve(process.argv[2] || "/mnt/user-data/outputs/record-watch"); fs.mkdirSync(OUT, { recursive: true });
const IBR = 296, GWR = 1084;   // keep in step with REC in js/records.js

const cat = JSON.parse(fs.readFileSync(path.join(ROOT, "catalog.json"), "utf8"));
const pub = cat.books.filter(b => b.status === "sale");
const count = pub.length, ibrNeed = IBR + 1, gwrNeed = GWR + 1;
const d = { count, ibrNeed, gwrNeed, ibrLeft: Math.max(0, ibrNeed - count), gwrLeft: Math.max(0, gwrNeed - count) };
const date = b => (b.formats && b.formats.ebook && b.formats.ebook.kdpPublished) || "";
d.latest = pub.slice().sort((a, b) => date(b).localeCompare(date(a)));
d.covers = d.latest.filter(b => b.cover && !/^https?:/.test(b.cover) && fs.existsSync(path.join(ROOT, b.cover))).slice(0, 4).map(b => "../../../" + b.cover);

// weekly caption, rotating through 4 versions by week number
const wk = Math.floor((Date.now() + 330 * 60000) / (7 * 86400000));
const f = n => Number(n).toLocaleString("en-IN");
const newest = d.latest[0] ? d.latest[0].title : "";
const CAP = [
  `📚 ${f(d.count)} books published. Only ${f(d.ibrLeft)} more to break the India Book of Records.\n\nI'm writing, as Sanatani V, towards the record for the most books written and published by one person in India, and then the world record (${f(d.gwrLeft)} to go). Every new book moves the countdown.\n\n🔮 When do you think I'll break it? Make your prediction and I'll reply to you personally:\n👉 vsofficial.vercel.app/records.html\n📖 All books: vsofficial.vercel.app/bookstore.html`,
  `⏳ Record Watch, this week: ${f(d.ibrLeft)} books to go for the India Book of Records, ${f(d.gwrLeft)} for Guinness World Records.\n\n${f(d.count)} books are out now under my pen name Sanatani V, on numerology, spirituality, the mind, business and fiction.${newest ? `\nLatest release: ${newest}.` : ""}\n\nGuess the month I break the India record 👇\nvsofficial.vercel.app/records.html`,
  `Most people write one book. I'm going for 297. ✍️\n\n${f(d.count)} published, ${f(d.ibrLeft)} to go to break the India Book of Records, then ${f(d.gwrLeft)} more for the world record.\n\nWatch the counter move every week and tell me when you think I'll do it. I read and reply to every prediction 🙏\n👉 vsofficial.vercel.app/records.html`,
  `🏆 Countdown update from Sanatani V\n\n✅ Books published: ${f(d.count)}\n🇮🇳 India Book of Records: ${f(d.ibrLeft)} to go\n🌍 Guinness World Records: ${f(d.gwrLeft)} to go\n\nYour support keeps the pen moving. Drop your prediction for the record date here:\nvsofficial.vercel.app/records.html\n📖 vsofficial.vercel.app/bookstore.html`
];
const TAGS = "\n\n#SanataniV #RecordWatch #IndiaBookOfRecords #GuinnessWorldRecords #Author #Books #IndianAuthor #WorldRecord #Nonchalant";
const cap = CAP[wk % CAP.length];
fs.writeFileSync(path.join(OUT, "caption.txt"), cap + TAGS);
fs.writeFileSync(path.join(OUT, "whatsapp.txt"), cap);
fs.writeFileSync(path.join(OUT, "data.json"), JSON.stringify({ ...d, latest: d.latest.slice(0, 4).map(b => b.title), captionVersion: wk % CAP.length + 1, renderedAt: new Date().toISOString() }, null, 2));

const br = await chromium.launch();
for (const [fmt, h, file] of [["feed", 1350, "poster.jpg"], ["story", 1920, "story.jpg"]]) {
  const p = await br.newPage({ viewport: { width: 1080, height: h } });
  await p.goto(pathToFileURL(path.join(DIR, "template.html")).href + "?" + fmt);
  await p.evaluate(x => window.fill(x), { ...d, latest: undefined });
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600);
  await p.locator("#c").screenshot({ path: path.join(OUT, file), type: "jpeg", quality: 90 });
  await p.close();
}
await br.close();
console.log(JSON.stringify({ out: OUT, count: d.count, ibrLeft: d.ibrLeft, gwrLeft: d.gwrLeft, caption: wk % CAP.length + 1 }));
