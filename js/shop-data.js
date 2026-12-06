// ShopIndia catalogue data shared by shopindia.html and shopindia-item.html.
// SPONSORED = items the owner publishes himself (shown first, with a "Sponsored" badge). Visitor items come from /api/market.
// To add a sponsored item: copy one block below, give it a new unique id, and add that id to STATIC_IDS in api/listing.mjs.
window.SHOPINDIA = (function(){
  const CATEGORIES = [
    { id: 'cars',        name: 'Cars',                 icon: '🚗' },
    { id: 'bikes',       name: 'Motorcycles & Scooters', icon: '🏍️' },
    { id: 'electronics', name: 'Electronics & Appliances', icon: '🔊' },
    { id: 'mobiles',     name: 'Mobiles & Tablets',    icon: '📱' },
    { id: 'computers',   name: 'Computers & Laptops',  icon: '💻' },
    { id: 'furniture',   name: 'Furniture & Home',     icon: '🛋️' },
    { id: 'fashion',     name: 'Fashion & Accessories', icon: '👜' },
    { id: 'books',       name: 'Books, Music & Hobbies', icon: '📚' },
    { id: 'sports',      name: 'Sports & Fitness',     icon: '🏏' },
    { id: 'kids',        name: 'Kids & Baby',          icon: '🧸' },
    { id: 'collectibles',name: 'Collectibles & Art',   icon: '🏺' },
    { id: 'other',       name: 'Everything else',      icon: '📦' },
  ];
  const CONDITIONS = ['New', 'Like new', 'Good', 'Fair', 'For parts'];
  // Top Brands (top-brands.html) has more categories than the marketplace: businesses and services as well as goods.
  // Keep the ids in step with CATS in api/bids.mjs.
  const BID_GROUPS = [
    { name: 'Books & Authors', cats: [
      { id: 'top-books', name: 'Top Books', icon: '📚' }, { id: 'publishers', name: 'Publishers & Bookstores', icon: '🏬' } ] },
    { name: 'Food & Dining', cats: [
      { id: 'restaurants', name: 'Restaurants', icon: '🍽️' }, { id: 'family-dining', name: 'Family Dining', icon: '👨‍👩‍👧' }, { id: 'tandoor', name: 'Tandoor & North Indian', icon: '🍢' },
      { id: 'satvik-food', name: 'Pure Veg & Satvik Food', icon: '🥗' }, { id: 'cafes', name: 'Cafés & Bakeries', icon: '☕' }, { id: 'sweets', name: 'Sweets & Mithai', icon: '🍬' },
      { id: 'catering', name: 'Catering', icon: '🍛' }, { id: 'tiffin', name: 'Cloud Kitchens & Tiffin', icon: '🥡' } ] },
    { name: 'Clubs, Events & Weddings', cats: [
      { id: 'clubs', name: 'Clubs & Lounges', icon: '🎶' }, { id: 'venues', name: 'Banquets & Event Venues', icon: '🏛️' }, { id: 'events', name: 'Event Management', icon: '🎪' },
      { id: 'weddings', name: 'Wedding Services', icon: '💍' }, { id: 'music', name: 'DJs & Live Music', icon: '🎧' }, { id: 'photography', name: 'Photography & Video', icon: '📸' } ] },
    { name: 'Spiritual & Satvik', cats: [
      { id: 'rudraksh', name: 'Rudraksh & Gemstones', icon: '📿' }, { id: 'satvik-life', name: 'Satvik Living', icon: '🌿' }, { id: 'pooja', name: 'Pooja Samagri & Idols', icon: '🪔' },
      { id: 'astrology', name: 'Astrology & Numerology', icon: '🔢' }, { id: 'yoga', name: 'Yoga & Meditation', icon: '🧘' }, { id: 'ayurveda', name: 'Ayurveda & Wellness', icon: '🌱' },
      { id: 'vastu', name: 'Vastu & Feng Shui', icon: '🧭' }, { id: 'pilgrimage', name: 'Pilgrimage & Yatra Tours', icon: '🛕' } ] },
    { name: 'Stay & Travel', cats: [
      { id: 'hotels', name: 'Hotels & Resorts', icon: '🏨' }, { id: 'homestays', name: 'Homestays & Farmhouses', icon: '🏡' }, { id: 'travel', name: 'Travel & Tours', icon: '✈️' },
      { id: 'cabs', name: 'Cabs & Self-drive', icon: '🚕' } ] },
    { name: 'Health & Beauty', cats: [
      { id: 'gyms', name: 'Gyms & Fitness', icon: '🏋️' }, { id: 'salons', name: 'Salons & Spa', icon: '💇' }, { id: 'clinics', name: 'Clinics & Diagnostics', icon: '🩺' } ] },
    { name: 'Home, Work & Services', cats: [
      { id: 'real-estate', name: 'Real Estate', icon: '🏢' }, { id: 'interiors', name: 'Interior Design', icon: '🛋️' }, { id: 'home-services', name: 'Home Services & Repairs', icon: '🔧' },
      { id: 'packers', name: 'Packers & Movers', icon: '📦' }, { id: 'education', name: 'Education & Coaching', icon: '🎓' }, { id: 'finance', name: 'CA, Tax & Finance', icon: '📊' },
      { id: 'legal', name: 'Lawyers & Legal', icon: '⚖️' }, { id: 'digital', name: 'Digital Marketing & IT', icon: '💡' }, { id: 'printing', name: 'Printing & Gifting', icon: '🎁' } ] },
    { name: 'Shopping', cats: null },   // filled with the marketplace categories + Jewellery below
  ];
  const HOUSE = { business: 'Sanatani V', tagline: 'Numerology readings, Life Blueprints and books by Vishal Singh', website: 'numerology.html', more: 'bookstore.html', logo: 'assets/brand/sanatani-v-emblem.webp' };
  const OWNER_WA = '919136540798', OWNER_PHONE = '+91 91365 40798';
  const ABT = 'Bose / Abt Electronics', EVO = 'evo India', ACI = 'Autocar India';

  const SPONSORED = [
    {
      id: 'skoda-superb-2nd-gen-mumbai', sponsored: true, category: 'cars',
      title: 'Škoda Superb 1.8 TSI', price: 275000, city: 'Mumbai', condition: 'Like new', postedAt: '2026-12-06',
      subtitle: '2nd-generation Superb · Petrol · 6-speed manual · Burgundy with beige leather · Mumbai (MH-01)',
      photos: [
        { src: 'assets/listings/skoda-superb/front-34.webp', alt: 'Front three-quarter view' },
        { src: 'assets/listings/skoda-superb/rear-34.webp', alt: 'Rear three-quarter view' },
        { src: 'assets/listings/skoda-superb/side.webp', alt: 'Side profile, rear doors' },
        { src: 'assets/listings/skoda-superb/side-2.webp', alt: 'Side profile' },
        { src: 'assets/listings/skoda-superb/side-rear.webp', alt: 'Side and roof' },
        { src: 'assets/listings/skoda-superb/rear.webp', alt: 'Rear view' },
        { src: 'assets/listings/skoda-superb/rear-top.webp', alt: 'Rear window and boot' },
        { src: 'assets/listings/skoda-superb/interior-dash.webp', alt: 'Dashboard, steering and touchscreen' },
      ],
      video: { src: 'assets/listings/skoda-superb/interior-walkaround.mp4', poster: 'assets/listings/skoda-superb/interior-poster.jpg', label: 'Interior walk-around' },
      facts: [['Fuel', 'Petrol, 1.8 TSI turbo'], ['Gearbox', '6-speed manual'], ['Registration', 'MH-01 (Mumbai)'], ['Interior', 'Beige leather, wood trim'], ['Year · km · owners', 'On request'], ['Seller', 'Vishal Singh']],
      note: ['Mint condition.', 'Rarely used.', 'No work. Just buy and drive.', 'Insurance value ₹12 L, valid.', 'Passing done.'],
      specsTitle: 'Specifications · Škoda Superb 1.8 TSI MT (2nd generation, India 2009–2014)',
      specs: [
        ['Engine & performance', [['Engine', '1.8 TSI turbocharged petrol, 4-cylinder, 16-valve DOHC, direct injection'], ['Displacement', '1,798 cc'], ['Power', '160 PS @ 4,500–6,200 rpm'], ['Torque', '250 Nm @ 1,500–4,500 rpm'], ['Gearbox', '6-speed manual'], ['Drive', 'Front-wheel drive'], ['0–100 km/h', '10.4 s (CarWale road test, manual)'], ['Top speed', '220 km/h (claimed)'], ['Fuel economy', '13.1–13.7 km/l (ARAI)'], ['Fuel tank', '60 litres']]],
        ['Size, chassis & wheels', [['Length × width × height', '4,838 × 1,817 × 1,482 mm'], ['Wheelbase', '2,761 mm'], ['Ground clearance', '158 mm'], ['Boot space', '565 litres'], ['Kerb weight', 'About 1,520 kg'], ['Seats', '5'], ['Brakes', 'Disc, front and rear'], ['Suspension', 'McPherson front, multi-element axle rear'], ['Steering', 'Electro-mechanical power steering, 5.4 m turning radius'], ['Wheels & tyres', '16-inch alloys, 205/55 R16 tubeless']]],
      ],
      specNote: "Seen in this car's photos and video: beige leather seats, wood-finish dashboard trim, multi-function steering wheel, alloy wheels, and an aftermarket touchscreen head unit. Specifications are the manufacturer's published figures for this model and variant, from CarDekho, CarTrade and CarWale; please confirm the exact features with the owner. Original price new in India: about ₹18.3–21 lakh ex-showroom for the 1.8 TSI manual. Number plate blurred in the photos.",
      contact: { wa: OWNER_WA, phone: OWNER_PHONE, name: 'Vishal Singh' },
    },
    {
      id: 'benelli-tnt-600i-2015', sponsored: true, category: 'bikes',
      title: 'Benelli TNT 600i (2015)', price: 375000, city: 'Mumbai', condition: 'Like new', postedAt: '2026-12-06',
      subtitle: '600cc in-line four · Naked streetfighter · Black · 2015 DSK-Benelli model',
      representative: true,
      photos: [
        { src: 'https://media.evoindia.com/hero_Benelli-TNT-600i-7-900x527.webp', alt: 'Benelli TNT 600i', credit: EVO },
        { src: 'https://media.evoindia.com/Benelli-TNT-600i-1.jpg', alt: 'Benelli TNT 600i', credit: EVO },
        { src: 'https://media.evoindia.com/Benelli-TNT-600i-2.jpg', alt: 'Benelli TNT 600i', credit: EVO },
        { src: 'https://media.evoindia.com/Benelli-TNT-600i-3.jpg', alt: 'Benelli TNT 600i', credit: EVO },
        { src: 'https://media.evoindia.com/Benelli-TNT-600i-4.jpg', alt: 'Benelli TNT 600i', credit: EVO },
        { src: 'https://media.evoindia.com/Benelli-TNT-600i-5.jpg', alt: 'Benelli TNT 600i', credit: EVO },
        { src: 'https://cdn-s3.autocarindia.com/legacy/cdni/Galleries/20141030032113_Untitled-2.jpg', alt: '600cc four-cylinder engine', credit: ACI },
        { src: 'https://cdn-s3.autocarindia.com/legacy/cdni/Galleries/20141030032113_Untitled-3.jpg', alt: 'Twin headlights', credit: ACI },
        { src: 'https://cdn-s3.autocarindia.com/legacy/cdni/Galleries/20141030032114_Untitled-4.jpg', alt: 'Twin front discs, USD fork', credit: ACI },
        { src: 'https://cdn-s3.autocarindia.com/legacy/cdni/Galleries/20141030032115_Untitled-6.jpg', alt: '15-litre tank', credit: ACI },
        { src: 'https://cdn-s3.autocarindia.com/legacy/cdni/Galleries/20141030032116_Untitled-7.jpg', alt: 'Split seat', credit: ACI },
        { src: 'https://cdn-s3.autocarindia.com/legacy/cdni/Galleries/20141030032116_Untitled-8.jpg', alt: 'Side-mounted monoshock', credit: ACI },
        { src: 'https://cdn-s3.autocarindia.com/legacy/cdni/Galleries/20141030032117_Untitled-9.jpg', alt: 'Twin under-seat exhausts', credit: ACI },
        { src: 'https://cdn-s3.autocarindia.com/legacy/cdni/Galleries/20141030032117_Untitled-10.jpg', alt: 'Rear disc, alloy swingarm', credit: ACI },
      ],
      facts: [['Year', '2015'], ['Colour', 'Black'], ['Engine', '600cc in-line four'], ['Gearbox', '6-speed'], ['km · owners', 'On request'], ['Seller', 'Vishal Singh']],
      note: ['2015 model.', 'Mint condition.', 'Black.'],
      specsTitle: 'Specifications · Benelli TNT 600i (DSK-Benelli, India, 2014–2016 model)',
      specs: [
        ['Engine & performance', [['Engine', '600cc liquid-cooled in-line four, DOHC, 16 valves, fuel-injected'], ['Bore × stroke', '65 × 45.2 mm'], ['Power', 'About 82–85 bhp @ 11,500 rpm'], ['Torque', '52–54.6 Nm @ 10,500 rpm'], ['Gearbox', '6-speed, chain drive'], ['Fuel economy', 'About 18–19 km/l; range about 270–285 km'], ['Fuel tank', '15 litres']]],
        ['Chassis & size', [['Front suspension', '50 mm upside-down fork'], ['Rear suspension', 'Offset monoshock, preload adjustable'], ['Brakes', '320 mm twin discs front, single disc rear'], ['Kerb weight', '231 kg'], ['Seat height', '800 mm'], ['L × W × H', '2,160 × 800 × 1,180 mm'], ['Wheelbase · ground clearance', '1,480 mm · 150 mm']]],
      ],
      specNote: 'Published figures for this model from evo India, BikeWale, Bikes4Sale and MotorcycleSpecs (sources differ slightly on power and torque, so a range is shown). New price in India was about ₹5.42 lakh ex-showroom. Photos are of the same model from evo India and Autocar India, shown for reference; they may not show a black bike.',
      contact: { wa: OWNER_WA, phone: OWNER_PHONE, name: 'Vishal Singh' },
    },
    {
      id: 'bose-321-gs-series-2', sponsored: true, category: 'electronics',
      title: 'Bose 3·2·1 GS Series II', price: 20000, city: 'Mumbai', condition: 'Good', postedAt: '2026-12-06',
      subtitle: 'DVD home entertainment system · Two Gemstone speakers + Acoustimass bass module · With Bluetooth dongle',
      representative: true, containPhotos: true,
      photos: [
        { src: 'https://content.abt.com/media/images/products/BDP_Images/big_321gsiisil.jpg', alt: 'Bose 3·2·1 GS Series II system', credit: ABT },
        { src: 'https://content.abt.com/media/images/products/l_321gsiisil.jpg', alt: 'Bose 3·2·1 GS Series II system, alternate view', credit: ABT },
        { src: 'https://content.abt.com/media/images/products/BDP_Images/big_321gsxiiibk.jpg', alt: 'Bose 3·2·1 family system in black (GSX Series III)', credit: ABT },
      ],
      facts: [['System', 'Bose 3·2·1 GS Series II'], ['Type', '2.1 DVD home theatre'], ['In the set', 'Media centre, 2 speakers, bass module'], ['Extra', 'Bluetooth dongle: play from your phone'], ['Age · condition', 'On request'], ['Seller', 'Vishal Singh']],
      note: ['Bose 3·2·1 GS Series II system.', 'Comes with a Bluetooth dongle, so you can play music from your phone.', 'Ask the owner for a live demo, photos or a video of the actual set.'],
      specsTitle: 'Specifications · Bose 3·2·1 GS Series II DVD home entertainment system (sold 2004–2008)',
      specs: [
        ['System', [['Speakers', 'Two Gemstone speaker arrays + hideaway Acoustimass bass module (2.1)'], ['Media centre', 'Progressive-scan DVD / CD player with AM/FM tuner'], ['Surround', 'Dolby Digital and DTS decoding; Bose TrueSpace processing gives a surround effect from two speakers'], ['Discs', 'DVD video, audio CD, Video CD, CD-R/RW with MP3'], ['Remote', '3·2·1 universal remote (also runs TV and set-top box)'], ['Expansion', 'Bose link: connects to compatible Bose Lifestyle systems'], ['Added', 'Bluetooth dongle for wireless music from a phone']]],
        ['Sizes & weights', [['Media centre', '8.3 × 34.9 × 25.4 cm (H × W × D), 3 kg'], ['Each Gemstone speaker', '10.5 × 14 × 6.4 cm, 0.45 kg'], ['Acoustimass module', '36.7 × 22.2 × 48.5 cm, 10.6 kg'], ['Speaker finishes', 'Graphite Gray or Silver']]],
      ],
      specNote: "Manufacturer specifications from the Bose product sheet and US retailers Abt and B&H. Photos are of the same model from Bose / Abt Electronics, shown for reference; the item for sale is the owner's own set.",
      contact: { wa: OWNER_WA, phone: OWNER_PHONE, name: 'Vishal Singh' },
    },
  ];

  BID_GROUPS[BID_GROUPS.length - 1].cats = CATEGORIES.concat([{ id: 'jewellery', name: 'Jewellery', icon: '💎' }]);
  const BID_CATEGORIES = BID_GROUPS.flatMap(g => g.cats.map(c => ({ ...c, group: g.name })));
  const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
  const cat = (id) => CATEGORIES.find(c => c.id === id) || BID_CATEGORIES.find(c => c.id === id) || CATEGORIES[CATEGORIES.length - 1];
  return { CATEGORIES, CONDITIONS, SPONSORED, OWNER_WA, OWNER_PHONE, BID_GROUPS, BID_CATEGORIES, HOUSE, inr, cat };
})();
