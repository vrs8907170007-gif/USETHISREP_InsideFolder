/* ===========================================================
   LIVE DEMOS — the websites shown on live-demos.html.
   To add a site: copy one block, give it a new id (lowercase, dashes),
   and add "demo-<id>" to STATIC_IDS in api/listing.mjs so it gets a comment thread.
   price   = what the client pays for a site like this (₹)
   advance = what they pay now by UPI QR to book it (₹); the balance is paid on delivery
   shot    = card image (a screenshot in assets/demos/); preview = page shown live on the back of the card
   =========================================================== */
window.LIVE_DEMOS = [
  {
    id: 'vsofficial',
    title: 'Personal brand website',
    tagline: 'A complete personal-brand site with shop, bookings, blog and payments',
    url: 'https://vsofficial.vercel.app/',
    preview: 'index.html',
    shot: 'assets/demos/vsofficial.webp',
    pkg: 'complete-store',
    specs: [
      '25+ pages: story, career, gallery, certificates, ventures, contact',
      'Bookstore with hover teaser videos and Amazon links',
      'Numerology bookings with PDF report delivery',
      'ShopIndia marketplace and Top Brands bidding',
      'Daily Wisdom blog with comments and owner moderation',
      'UPI QR + screenshot check, Razorpay cards, email and WhatsApp alerts',
      'Mobile-first, fast, SEO-ready'
    ],
    tools: ['HTML5', 'CSS3', 'JavaScript', 'Vercel hosting', 'Vercel Functions', 'Upstash Redis', 'Razorpay', 'UPI QR', 'Tesseract OCR', 'FormSubmit', 'GitHub', 'Playwright tests', 'Claude AI']
  },
  {
    id: 'shopindia',
    title: 'ShopIndia marketplace',
    tagline: 'Buy & sell marketplace with categories, approvals and sponsored ads',
    url: 'https://vsofficial.vercel.app/shopindia.html',
    preview: 'shopindia.html',
    shot: 'assets/demos/shopindia.webp',
    pkg: 'complete-store',
    specs: [
      '12 categories, search and filters',
      'Visitors post items with photos; nothing goes live until you approve',
      'Sponsored listings for your own items',
      'Item pages with galleries, specs and video',
      'Public Q&A with buyers’ phone and email kept private',
      'Owner panel: approve, reject, mark sold, renew'
    ],
    tools: ['HTML5', 'CSS3', 'JavaScript', 'Vercel Functions', 'Upstash Redis', 'WhatsApp links', 'Claude AI']
  },
  {
    id: 'top-brands',
    title: 'Top Brands bidding platform',
    tagline: 'Businesses bid for Top 10 spots in 53 categories, live',
    url: 'https://vsofficial.vercel.app/top-brands.html',
    preview: 'top-brands.html',
    shot: 'assets/demos/top-brands.webp',
    pkg: 'complete-store',
    specs: [
      'Open bidding with instant re-ranking when a higher bid is confirmed',
      '53 categories in 8 groups, Top 10 per category',
      'UPI QR with automatic screenshot check (green / orange / red)',
      'Razorpay card payments',
      'Live ticker, stats and public updates feed',
      'Owner approval panel and WhatsApp alerts'
    ],
    tools: ['HTML5', 'CSS3', 'JavaScript', 'Vercel Functions', 'Upstash Redis', 'Razorpay', 'Tesseract OCR', 'CallMeBot WhatsApp', 'Claude AI']
  },
  {
    id: 'numerology',
    title: 'Numerology booking & reports',
    tagline: 'Service bookings with payments and automated PDF reports',
    url: 'https://vsofficial.vercel.app/numerology.html',
    preview: 'numerology.html',
    shot: 'assets/demos/numerology.webp',
    pkg: 'smart-automation',
    specs: [
      'Free instant calculator to bring in visitors',
      'Packages with add-ons and a guided booking form',
      'UPI QR payment with proof upload',
      'Branded PDF reports in English and Hindi',
      'Live "reports generated" counter',
      'WhatsApp and email follow-up'
    ],
    tools: ['HTML5', 'CSS3', 'JavaScript', 'Python report engine', 'FormSubmit', 'Vercel', 'Claude AI']
  },
  {
    id: 'bookstore',
    title: 'Author bookstore',
    tagline: 'Book catalogue with teaser videos, direct orders and Amazon links',
    url: 'https://vsofficial.vercel.app/bookstore.html',
    preview: 'bookstore.html',
    shot: 'assets/demos/bookstore.webp',
    pkg: 'ai-store-upi',
    specs: [
      'Book grid with covers, series and hover teaser videos',
      'Amazon links for every format',
      'Direct signed-copy orders: UPI QR or Razorpay',
      'Books-sold counter synced from KDP',
      'Order emails with packing list and shipping label'
    ],
    tools: ['HTML5', 'CSS3', 'JavaScript', 'Vercel Functions', 'Razorpay', 'FormSubmit', 'Claude AI']
  },
  {
    id: 'coffumez',
    title: 'Coffumez perfume store',
    tagline: 'Fragrance e-commerce store with collections, festive themes and WhatsApp ordering',
    url: 'https://coffumez.vercel.app/',
    shot: 'assets/demos/coffumez.webp',
    pkg: 'complete-store',
    specs: [
      'Perfumes, minis and attars with size-based pricing',
      'Collections, bestsellers and flip cards to pick a size',
      'Cart offers applied automatically',
      'Festival looks that change by date',
      'Account, search, cart and WhatsApp ordering'
    ],
    tools: ['HTML5', 'CSS3', 'JavaScript', 'Vercel hosting', 'WhatsApp chat']
  },
  {
    id: 'moneybazaar',
    title: 'Money Bazaar policy marketplace',
    tagline: 'Insurance and investment plan marketplace with a returns calculator',
    url: 'https://moneybazaar.vercel.app/',
    shot: 'assets/demos/moneybazaar.webp',
    pkg: 'ai-store-upi',
    specs: [
      'Plan marketplace with compare-returns pages',
      'Wealth calculator for maturity payouts',
      'AI search and AI policy advisor chat',
      'Login / register and portfolio tracker',
      '25 colour themes and fonts'
    ],
    tools: ['HTML5', 'CSS3', 'JavaScript', 'Vercel hosting', 'AI assistant']
  },
  {
    id: 'foreverfyre',
    title: 'Forever Fyre festival website',
    tagline: 'Ten-night music festival site with countdown, night-by-night plans and investor section',
    url: 'https://www.foreverfyre.com/',
    shot: 'assets/demos/foreverfyre.webp',
    pkg: 'ai-concierge',
    specs: [
      'Cinematic hero with live countdown',
      'Ten flip cards, one per festival night',
      '"Build your Forever Fyre" planner',
      'Animated mascot guide, sound toggle, look & feel panel',
      'WhatsApp chat and investor section'
    ],
    tools: ['HTML5', 'CSS3', 'JavaScript', 'Animations', 'WhatsApp chat']
  }
];
/* ===========================================================
   PACKAGES, ADD-ONS, AMC — prices in ₹, before GST.
   advance = 30% of the order total, paid by UPI QR to book.
   =========================================================== */
window.LD_PACKAGES = [
  { id:'starter', no:1, name:'Starter Business Website', price:6999, delivery:'5 days', market:'₹8,000–15,000',
    lead:'A clean, fast website that puts your business on the map.',
    features:['5 responsive pages: About, Team, Products/Services, Offers, Contact','Colour theme matched to your brand','Mobile-first design and basic on-page SEO','Contact form and WhatsApp click-to-chat','Free deployment with SSL (https)'] },
  { id:'ai-ready', no:2, name:'AI-Ready Website', price:12999, delivery:'7 days', market:'₹15,000–25,000',
    lead:'Everything in Starter, plus an assistant that answers visitors for you.',
    features:['Everything in Starter','AI FAQ assistant trained on your business information','Live WhatsApp chat button','Google Maps, social links and reviews section','Choice of 50+ curated designs'] },
  { id:'smart-automation', no:3, name:'Smart Automation Website', price:19999, delivery:'10 days', market:'₹25,000–45,000',
    lead:'Collect leads and reply to them automatically, day and night.',
    features:['Everything in AI-Ready','Lead forms saved to Google Sheets','Instant auto-reply to every visitor (email / WhatsApp)','Weekly lead report emailed from your own Gmail','Visitor analytics'] },
  { id:'ai-store-upi', no:4, name:'AI Store – UPI', price:24999, delivery:'14 days', market:'₹25,000–35,000', popular:true,
    lead:'Sell online with UPI and no payment-gateway fees.',
    features:['Everything in Smart Automation','Product catalogue (up to 50 items) and cart','UPI QR checkout with automatic UTR + screenshot check','Order emails and WhatsApp alerts','Owner order panel'] },
  { id:'complete-store', no:5, name:'Complete E-commerce Store', price:44999, delivery:'21 days', market:'₹50,000–1,00,000',
    lead:'A full online store with cards, netbanking, EMI and order management.',
    features:['Everything in AI Store – UPI','Razorpay (cards, netbanking, UPI, EMI) or Shopify','Product database, inventory and order management','Customer accounts, coupons and GST invoices','Gateway fees (about 2% per sale) paid by you at actuals'] },
  { id:'ai-concierge', no:6, name:'AI Concierge Website', price:99999, from:true, delivery:'from 30 days', market:'₹2,00,000–8,00,000',
    lead:'A world-class, fully AI-driven website that sells for you.',
    features:['Custom design with high-end motion and visual effects','AI concierge that greets visitors, answers, advises what to buy and guides them to the right service','Appointment booking and payments inside the chat','Hands over to you on WhatsApp when a human is needed','Hindi + English, with a dashboard of every conversation'] }
];
window.LD_ADDONS = [
  { id:'micro-anim', name:'Micro-animation (CSS / Lottie)', price:1499, unit:'each' },
  { id:'anim-2d', name:'2D animation / animated banner', price:3499, unit:'each' },
  { id:'anim-3d', name:'3D animation / 3D product view', price:6499, unit:'each' },
  { id:'page', name:'Extra page', price:699, unit:'per page' },
  { id:'dropdown', name:'Dropdown menu page', price:699, unit:'per page' },
  { id:'form', name:'Extra form', price:999, unit:'per form' },
  { id:'logo', name:'Logo design (3 options)', price:1499, unit:'one-time' },
  { id:'gbp', name:'Google Business Profile setup', price:999, unit:'one-time' },
  { id:'seo', name:'SEO starter pack (sitemap, schema, 10 keywords)', price:1999, unit:'one-time' },
  { id:'lang', name:'Hindi / Marathi version (up to 5 pages)', price:1999, unit:'per language' },
  { id:'blog', name:'Blog / news section', price:2999, unit:'one-time' },
  { id:'booking', name:'Appointment / booking calendar', price:2999, unit:'one-time' },
  { id:'products', name:'Product upload', price:999, unit:'per 25 products' },
  { id:'email', name:'Professional email (you@yourbrand.com)', price:999, unit:'setup' },
  { id:'copy', name:'Copywriting', price:499, unit:'per page' }
];
window.LD_AMC = [
  { id:'amc-basic', name:'Care', price:499, points:['Security and uptime checks','1 small change a month','WhatsApp support, reply within 4 working hours'] },
  { id:'amc-plus', name:'Care Plus', price:999, points:['Everything in Care','4 small changes a month','Monthly visitor report','AI assistant usage at cost'] },
  { id:'amc-pro', name:'Care Pro', price:1999, points:['Everything in Care Plus','Unlimited small changes','24x7 WhatsApp + phone support','Priority fixes the same day'] }
];
window.LD_EXPRESS = 0.25;   // 72-hour delivery: +25% of the package
window.LD_ADVANCE = 0.30;   // booking advance
