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
    price: 24999, advance: 7499, delivery: '21 days',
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
    price: 14999, advance: 4499, delivery: '14 days',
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
    price: 19999, advance: 5999, delivery: '14 days',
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
    price: 12999, advance: 3999, delivery: '10 days',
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
    price: 9999, advance: 2999, delivery: '7 days',
    specs: [
      'Book grid with covers, series and hover teaser videos',
      'Amazon links for every format',
      'Direct signed-copy orders: UPI QR or Razorpay',
      'Books-sold counter synced from KDP',
      'Order emails with packing list and shipping label'
    ],
    tools: ['HTML5', 'CSS3', 'JavaScript', 'Vercel Functions', 'Razorpay', 'FormSubmit', 'Claude AI']
  }
];
