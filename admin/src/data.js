import {A} from './assets'
export const cats = ['Skincare', 'Makeup', 'Hair Care', 'Fragrance', 'Beauty Tools', 'Beauty Kits']
export const products = [
  {
    id: 1,
    img: A.flowers,
    name: 'Hydrating Face Cream',
    price: 999,
    old: 1299,
    cat: 'Skincare',
    rating: 4.5,
  },
  {
    id: 2,
    img: A.lipstick,
    name: 'Matte Lipstick Set',
    price: 899,
    old: 1199,
    cat: 'Makeup',
    rating: 4.7,
  },
  {
    id: 3,
    img: A.serum,
    name: 'Vitamin C Serum',
    price: 1299,
    old: 1699,
    cat: 'Skincare',
    rating: 4.6,
  },
  {id: 4, img: A.tube, name: 'Face Wash', price: 599, cat: 'Skincare', rating: 4.3},
  {
    id: 5,
    img: A.plum,
    name: 'Night Repair Cream',
    price: 1599,
    old: 2499,
    cat: 'Skincare',
    rating: 4.6,
  },
  {
    id: 6,
    img: A.spf,
    name: 'Sunscreen SPF 50',
    price: 899,
    old: 1199,
    cat: 'Skincare',
    rating: 4.4,
  },
  {id: 7, img: A.argan, name: 'Argan Hair Oil', price: 799, cat: 'Hair Care', rating: 4.3},
  {id: 8, img: A.rose, name: 'Rose Perfume', price: 2499, old: 2999, cat: 'Fragrance', rating: 4.8},
  {
    id: 9,
    img: A.brushes,
    name: 'Makeup Brush Set',
    price: 1999,
    old: 2499,
    cat: 'Beauty Tools',
    rating: 4.6,
  },
  {
    id: 10,
    img: A.kit,
    name: 'Glow Skincare Kit',
    price: 3299,
    old: 3999,
    cat: 'Beauty Kits',
    rating: 4.8,
  },
  {id: 11, img: A.pump, name: 'Aloe Soothing Gel', price: 499, cat: 'Skincare', rating: 4.2},
  {id: 12, img: A.oil, name: 'Nourishing Hair Serum', price: 849, cat: 'Hair Care', rating: 4.4},
]
const SZ = {
  1: [
    ['30 g', 0.6],
    ['50 g', 1],
    ['100 g', 1.7],
  ],
  2: [
    ['Set of 3', 0.7],
    ['Set of 5', 1],
  ],
  3: [
    ['15 ml', 0.6],
    ['30 ml', 1],
    ['50 ml', 1.5],
  ],
  4: [
    ['50 ml', 0.6],
    ['100 ml', 1],
    ['150 ml', 1.4],
  ],
  5: [
    ['30 g', 0.65],
    ['50 g', 1],
  ],
  6: [
    ['30 ml', 0.6],
    ['50 ml', 1],
    ['100 ml', 1.7],
  ],
  7: [
    ['50 ml', 0.6],
    ['100 ml', 1],
    ['200 ml', 1.7],
  ],
  8: [
    ['30 ml', 0.45],
    ['50 ml', 0.7],
    ['100 ml', 1],
  ],
  9: [
    ['12 pcs', 0.65],
    ['24 pcs', 1],
  ],
  10: [
    ['Mini kit', 0.6],
    ['Full kit', 1],
  ],
  11: [
    ['50 g', 0.6],
    ['100 g', 1],
    ['200 g', 1.6],
  ],
  12: [
    ['50 ml', 0.65],
    ['100 ml', 1],
  ],
}
const rp = (v, m) => (m === 1 ? v : Math.round((v * m) / 10) * 10 - 1)
products.forEach(p => {
  const s = SZ[p.id] || [['Standard', 1]]
  p.sizes = s.map(([l, m]) => ({l, price: rp(p.price, m), old: p.old ? rp(p.old, m) : undefined}))
  p.defSize = (s.find(x => x[1] === 1) || s[0])[0]
})
export const sizeOf = (p, l) => p.sizes.find(s => s.l === l) || p.sizes.find(s => s.l === p.defSize)
const SUB = {
  1: 'Face Cream',
  2: 'Lipstick',
  3: 'Serum',
  4: 'Face Wash',
  5: 'Face Cream',
  6: 'Sunscreen',
  7: 'Hair Oil',
  8: 'Perfume',
  9: 'Brush Sets',
  10: 'Skincare Kits',
  11: 'Aloe Gel',
  12: 'Hair Serum',
}
products.forEach(p => {
  p.sub = SUB[p.id]
})
export const mega = {
  Makeup: [
    ['Face', ['Foundation', 'Primer', 'Concealer', 'Compact', 'Blush']],
    ['Eyes', ['Mascara', 'Eyeliner', 'Kajal', 'Eyeshadow']],
    ['Lips', ['Lipstick', 'Lip Gloss', 'Lip Liner', 'Lip Balm']],
    ['Nails', ['Nail Polish', 'Nail Art']],
  ],
  Skincare: [
    [
      'Face Care',
      ['Face Cream', 'Face Wash', 'Serum', 'Sunscreen', 'Cleanser', 'Masks & Peels', 'Eye Cream'],
    ],
    ['Body Care', ['Body Lotion', 'Body Wash', 'Body Scrub', 'Hand Cream', 'Aloe Gel']],
  ],
  'Hair Care': [
    ['Hair Care', ['Shampoo', 'Conditioner', 'Hair Oil', 'Hair Serum', 'Hair Mask']],
    ['Styling', ['Hair Gel', 'Hair Spray', 'Hair Accessories']],
  ],
  Fragrance: [
    ['Fragrances', ['Perfume', 'Deodorant', 'Body Mist', 'Attar']],
    ['Shop for', ['For Her', 'For Him', 'Gift Sets']],
  ],
  'Beauty Tools': [
    ['Makeup Tools', ['Brush Sets', 'Sponges', 'Eyelash Curlers']],
    ['Skin Tools', ['Face Rollers', 'Facial Steamers']],
    ['Hair Tools', ['Hair Dryers', 'Straighteners']],
  ],
  'Beauty Kits': [
    ['Kits', ['Skincare Kits', 'Makeup Kits', 'Travel Kits']],
    ['Gifts', ['Gift Sets', 'Festive Hampers']],
  ],
}
export const megaSalon = [
  ['Makeup', 'Makeup', ['Bridal Makeup', 'Makeup for Events']],
  ['Skin', 'Facial', ['Facial Treatment', 'Skin Care Package']],
  ['Hair', 'Hair Care', ['Hair Styling']],
  ['Nails', 'Nails', ['Manicure & Pedicure']],
]
export const services = [
  {id: 1, img: A.bridal, name: 'Bridal Makeup', price: 8500, cat: 'Makeup'},
  {id: 2, img: A.mask, name: 'Facial Treatment', price: 1800, cat: 'Facial'},
  {id: 3, img: A.salon, name: 'Hair Styling', price: 1500, cat: 'Hair Care'},
  {id: 4, img: A.hero, name: 'Manicure & Pedicure', price: 1200, cat: 'Nails'},
  {id: 5, img: A.facial, name: 'Skin Care Package', price: 3500, cat: 'Facial'},
  {id: 6, img: A.mk, name: 'Makeup for Events', price: 4500, cat: 'Makeup'},
]
export const competitions = [
  {
    id: 1,
    name: 'Miss LuviaB 2025',
    type: 'Fashion Show',
    tag: 'Fashion',
    icon: 'crown',
    img: A.c1,
    date: '15 Nov 2025',
    time: '6:00 PM',
    venue: 'Dubai, UAE',
    fee: 1500,
  },
  {
    id: 2,
    name: 'Beauty & Talent Show',
    type: 'Talent',
    tag: 'Beauty',
    icon: 'star',
    img: A.c2,
    date: '20 Dec 2025',
    time: '9:00 AM',
    venue: 'Abu Dhabi, UAE',
    fee: 1000,
  },
  {
    id: 3,
    name: 'Modeling Competition',
    type: 'Modeling',
    tag: 'Modeling',
    icon: 'user',
    img: A.c3,
    date: '10 Jan 2026',
    time: '5:00 PM',
    venue: 'Sharjah, UAE',
    fee: 1200,
  },
  {
    id: 4,
    name: 'Makeup Artistry Competition',
    type: 'Makeup',
    tag: 'Makeup',
    icon: 'spark',
    img: A.c4,
    date: '25 Jan 2026',
    time: '10:00 AM',
    venue: 'Dubai, UAE',
    fee: 1000,
  },
]
export const events = [
  {
    id: 1,
    tag: 'Women',
    img: A.e1,
    name: 'Women Empowerment Workshop',
    date: '15 May 2025',
    place: 'Dubai',
  },
  {
    id: 2,
    tag: 'Beauty',
    img: A.e2,
    name: 'Community Beauty Drive',
    date: '21 May 2025',
    place: 'Abu Dhabi',
  },
  {
    id: 3,
    tag: 'Health',
    img: A.e3,
    name: 'Health & Hygiene Awareness',
    date: '15 Jun 2025',
    place: 'Sharjah',
  },
]
export const orders = [
  {id: '#ORD1001', customer: 'Ahmed Ali', date: '12 Apr 2025', total: 2499, status: 'Delivered'},
  {id: '#ORD1002', customer: 'Fatima Khan', date: '10 Apr 2025', total: 1799, status: 'Pending'},
  {id: '#ORD1003', customer: 'Sara Ahmed', date: '08 Apr 2025', total: 3299, status: 'Pending'},
  {id: '#ORD1004', customer: 'Ali Raza', date: '05 Apr 2025', total: 999, status: 'Cancelled'},
]
export const revCount = {
  1: 120,
  2: 88,
  3: 76,
  4: 64,
  5: 54,
  6: 97,
  7: 41,
  8: 132,
  9: 67,
  10: 58,
  11: 23,
  12: 31,
}
export const info = {
  1: {
    desc: 'A lightweight cream that deeply hydrates and leaves skin soft, smooth and glowing.',
    bullets: [
      'Deep, long-lasting hydration',
      'Suitable for all skin types',
      'Dermatologically tested',
      'Absorbs quickly and feels non-greasy',
    ],
    qty: '50 g',
    type: 'All skin types',
  },
  2: {
    desc: 'A set of five richly pigmented matte liquid lipsticks that stay put all day.',
    bullets: [
      'Five shades in one set',
      'Long-wear matte finish',
      'Comfortable, non-drying feel',
      'Smudge-resistant formula',
    ],
    qty: '5 x 5 ml',
    type: 'All skin tones',
  },
  3: {
    desc: 'A brightening serum that helps even out skin tone and boost natural radiance.',
    bullets: [
      'Helps brighten dull-looking skin',
      'Lightweight and fast-absorbing',
      'Use daily, followed by sunscreen',
      'Dropper for easy, hygienic use',
    ],
    qty: '30 ml',
    type: 'All skin types',
  },
  4: {
    desc: 'A gentle daily cleanser that removes dirt and oil without stripping moisture.',
    bullets: [
      'Gentle on the skin',
      'Removes dirt, oil and makeup',
      'Soft, creamy lather',
      'Suitable for daily use',
    ],
    qty: '100 g',
    type: 'All skin types',
  },
  5: {
    desc: 'A rich overnight cream that nourishes and restores skin while you sleep.',
    bullets: [
      'Nourishes skin overnight',
      'Rich yet comfortable texture',
      'Helps skin look fresh by morning',
      'Dermatologically tested',
    ],
    qty: '50 g',
    type: 'Normal to dry skin',
  },
  6: {
    desc: 'A broad-spectrum daily sunscreen with a light, comfortable finish.',
    bullets: [
      'SPF 50 broad-spectrum protection',
      'Lightweight, no white cast',
      'Suitable for daily use',
      'Wears well under makeup',
    ],
    qty: '50 ml',
    type: 'All skin types',
  },
  7: {
    desc: 'A silky argan oil elixir that smooths frizz and adds shine to hair.',
    bullets: [
      'Controls frizz and flyaways',
      'Adds natural-looking shine',
      'Non-greasy, lightweight feel',
      'Pump bottle for easy use',
    ],
    qty: '100 ml',
    type: 'All hair types',
  },
  8: {
    desc: 'A fresh floral rose fragrance that is easy to wear every day.',
    bullets: [
      'Fresh and floral rose notes',
      'Long-lasting wear',
      'Elegant glass bottle',
      'A lovely gift for any occasion',
    ],
    qty: '100 ml',
    type: 'For her',
  },
  9: {
    desc: 'A complete set of soft brushes and tools for flawless everyday and party makeup.',
    bullets: [
      'Soft, easy-to-blend bristles',
      'Brushes for face and eyes',
      'Includes sponges and a wash bag',
      'Great for beginners and professionals',
    ],
    qty: 'Set of 20+ pieces',
    type: 'All makeup',
  },
  10: {
    desc: 'A curated skincare kit with essentials for a simple, glowing daily routine.',
    bullets: [
      'Cleanse, treat and moisturise',
      'Beautifully packed, ready to gift',
      'Travel-friendly sizes',
      'Suitable for most skin types',
    ],
    qty: 'Kit of 5',
    type: 'All skin types',
  },
  11: {
    desc: 'A cooling aloe gel that soothes and refreshes tired, sun-exposed skin.',
    bullets: [
      'Cooling and soothing feel',
      'Lightweight, sticky-free gel',
      'Use on face and body',
      'Pump pack for easy dispensing',
    ],
    qty: '150 ml',
    type: 'All skin types',
  },
  12: {
    desc: 'A nourishing serum that tames frizz and leaves hair smooth and glossy.',
    bullets: [
      'Smooths and detangles',
      'Adds glossy shine',
      'Lightweight, non-sticky',
      'Use on damp or dry hair',
    ],
    qty: '100 ml',
    type: 'All hair types',
  },
}
const RT = {
  Skincare: [
    'Lovely texture and it absorbs quickly. My skin feels soft all day.',
    'Good value for money. I noticed a difference in two weeks.',
    'Gentle on my skin with no irritation. Will buy again.',
  ],
  Makeup: [
    'Great pigmentation and it lasts all day.',
    'The shades are beautiful and easy to apply.',
    'Comfortable on the lips with no dryness.',
  ],
  'Hair Care': [
    'My hair feels smoother and shinier after a few uses.',
    'Not greasy at all and the fragrance is lovely.',
    'Good product for controlling frizz.',
  ],
  Fragrance: [
    'A fresh scent that lasts for hours.',
    'Gets a lot of compliments and the bottle is beautiful.',
    'Not too strong, perfect for daily wear.',
  ],
  'Beauty Tools': [
    'Soft bristles and good quality for the price.',
    'Blends really well and is easy to clean.',
    'A nice set, perfect for beginners and pros.',
  ],
  'Beauty Kits': [
    'A great gift set with everything I needed.',
    'Nicely packed and good value.',
    'The products are good quality.',
  ],
}
export const seedReviews = p => {
  const t = RT[p.cat] || RT.Skincare
  return [5, 4, 5].map((r, i) => ({
    id: `s${p.id}-${i}`,
    name: ['Priya S.', 'Aarti K.', 'Neha R.'][i],
    rating: r,
    title: ['Loved it', 'Good value', 'Highly recommend'][i],
    text: t[i],
    date: ['12 September 2026', '28 August 2026', '3 August 2026'][i],
    verified: true,
  }))
}

// ---------- stock for the first 12 products
products.forEach(p => {
  p.stock = {5: 3, 11: 0}[p.id] ?? 40
})
// ---------- generated catalogue (illustrations are built in code, replace with real photos later)
const PAL = [
  ['#fde8ef', '#e9defa', '#B5245F'],
  ['#fdeadf', '#fbd3e3', '#d4577f'],
  ['#e0f4ee', '#e6dcfb', '#2a9d8f'],
  ['#fff1d6', '#fde0ee', '#c9892f'],
  ['#e6e9fb', '#fbe3ee', '#5b6fd6'],
  ['#f4e1fb', '#fde8ef', '#9b3fb5'],
]
const dots = ['#e8b7a0', '#c98a7a', '#a9625e', '#f1d4c4', '#7d4a52', '#d9a7a0']
  .map(
    (c, k) => `<circle cx="${130 + (k % 3) * 70}" cy="${k < 3 ? 215 : 285}" r="26" fill="${c}"/>`,
  )
  .join('')
const BODY = {
  bottle: a =>
    `<rect x="155" y="190" width="90" height="150" rx="20" fill="#fff"/><rect x="155" y="270" width="90" height="70" rx="20" fill="${a}" opacity=".7"/><rect x="180" y="152" width="40" height="42" fill="#fff"/><rect x="170" y="118" width="60" height="38" rx="8" fill="${a}"/>`,
  tube: a =>
    `<rect x="162" y="120" width="76" height="190" rx="12" fill="#fff"/><rect x="162" y="120" width="76" height="30" rx="8" fill="${a}" opacity=".85"/><rect x="170" y="215" width="60" height="50" rx="6" fill="${a}" opacity=".35"/><rect x="178" y="308" width="44" height="34" rx="8" fill="${a}"/>`,
  jar: a =>
    `<rect x="115" y="190" width="170" height="48" rx="14" fill="${a}"/><rect x="125" y="236" width="150" height="104" rx="16" fill="#fff"/><rect x="150" y="266" width="100" height="42" rx="6" fill="${a}" opacity=".35"/>`,
  pump: a =>
    `<rect x="145" y="200" width="110" height="140" rx="22" fill="#fff"/><rect x="145" y="270" width="110" height="70" rx="22" fill="${a}" opacity=".7"/><rect x="190" y="150" width="20" height="52" fill="${a}"/><rect x="190" y="142" width="62" height="14" rx="7" fill="${a}"/>`,
  dropper: a =>
    `<rect x="150" y="195" width="100" height="145" rx="18" fill="#fff"/><rect x="150" y="265" width="100" height="75" rx="18" fill="${a}" opacity=".6"/><rect x="185" y="168" width="30" height="30" fill="#fff"/><rect x="178" y="100" width="44" height="72" rx="20" fill="${a}"/>`,
  spray: a =>
    `<rect x="150" y="200" width="100" height="140" rx="16" fill="#fff"/><rect x="150" y="270" width="100" height="70" rx="16" fill="${a}" opacity=".7"/><rect x="185" y="170" width="30" height="34" fill="#c9a27e"/><rect x="170" y="120" width="60" height="54" rx="8" fill="#c9a27e"/>`,
  lipstick: a =>
    `<rect x="160" y="262" width="80" height="84" rx="8" fill="#c9a27e"/><rect x="160" y="248" width="80" height="18" rx="4" fill="#a98562"/><polygon points="172,248 172,180 228,156 228,248" fill="${a}"/>`,
  compact: a =>
    `<circle cx="200" cy="235" r="88" fill="${a}"/><circle cx="200" cy="235" r="70" fill="#fff" opacity=".88"/><circle cx="200" cy="235" r="52" fill="${a}" opacity=".45"/>`,
  palette: () => `<rect x="90" y="175" width="220" height="150" rx="14" fill="#3b2a35"/>${dots}`,
  mascara: a =>
    `<rect x="188" y="105" width="24" height="125" rx="7" fill="#2a1b24"/><rect x="168" y="225" width="64" height="115" rx="12" fill="${a}"/>`,
  pen: a =>
    `<rect x="192" y="110" width="16" height="230" rx="8" fill="${a}"/><rect x="192" y="110" width="16" height="50" rx="8" fill="#2a1b24"/>`,
  nail: a =>
    `<rect x="160" y="215" width="80" height="125" rx="16" fill="${a}"/><rect x="185" y="140" width="30" height="80" rx="8" fill="#2a1b24"/>`,
  brush: a =>
    `<rect x="190" y="160" width="20" height="170" rx="8" fill="${a}"/><rect x="175" y="105" width="50" height="70" rx="22" fill="#e8c9b0"/>`,
  box: a =>
    `<rect x="105" y="185" width="190" height="150" rx="10" fill="${a}"/><rect x="105" y="185" width="190" height="36" rx="10" fill="#fff" opacity=".35"/><rect x="190" y="185" width="20" height="150" fill="#fff" opacity=".55"/>`,
  dryer: a =>
    `<rect x="105" y="150" width="150" height="76" rx="34" fill="${a}"/><rect x="215" y="215" width="38" height="115" rx="12" fill="#2a1b24"/>`,
  roller: a =>
    `<rect x="190" y="150" width="20" height="190" rx="8" fill="#e8c9b0"/><rect x="140" y="110" width="120" height="50" rx="24" fill="${a}"/>`,
}
export const art = (kind, i = 0) => {
  const [c1, c2, a] = PAL[i % PAL.length]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/><circle cx="200" cy="320" r="130" fill="#fff" opacity=".35"/><ellipse cx="200" cy="350" rx="90" ry="9" fill="#000" opacity=".12"/>${(BODY[kind] || BODY.bottle)(a)}</svg>`
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg)
}
const G = [
  ['Silk Finish Foundation', 'Makeup', 'Foundation', 899, 1199, 'bottle'],
  ['Dewy Glow Foundation', 'Makeup', 'Foundation', 799, 0, 'bottle'],
  ['Pore Blur Primer', 'Makeup', 'Primer', 649, 0, 'tube'],
  ['Full Cover Concealer', 'Makeup', 'Concealer', 449, 0, 'tube'],
  ['Oil-Control Compact', 'Makeup', 'Compact', 549, 0, 'compact'],
  ['Rose Petal Blush', 'Makeup', 'Blush', 499, 699, 'compact'],
  ['Volume Boost Mascara', 'Makeup', 'Mascara', 399, 0, 'mascara'],
  ['Waterproof Eyeliner', 'Makeup', 'Eyeliner', 299, 0, 'pen'],
  ['Smudge-proof Kajal', 'Makeup', 'Kajal', 199, 0, 'pen'],
  ['Nude Eyeshadow Palette', 'Makeup', 'Eyeshadow', 999, 1399, 'palette'],
  ['Creamy Matte Lipstick', 'Makeup', 'Lipstick', 449, 0, 'lipstick'],
  ['Velvet Red Lipstick', 'Makeup', 'Lipstick', 499, 0, 'lipstick'],
  ['Glossy Shine Lip Gloss', 'Makeup', 'Lip Gloss', 349, 0, 'tube'],
  ['Berry Lip Balm', 'Makeup', 'Lip Balm', 199, 0, 'tube'],
  ['Gel Finish Nail Polish', 'Makeup', 'Nail Polish', 249, 0, 'nail'],
  ['Pastel Nail Polish Set', 'Makeup', 'Nail Polish', 399, 499, 'nail'],
  ['Gentle Foaming Cleanser', 'Skincare', 'Cleanser', 499, 0, 'pump'],
  ['Neem Purifying Face Wash', 'Skincare', 'Face Wash', 299, 0, 'tube'],
  ['Clay Detox Mask', 'Skincare', 'Masks & Peels', 599, 0, 'jar'],
  ['Sheet Mask Pack of 5', 'Skincare', 'Masks & Peels', 349, 0, 'box'],
  ['Bright Eyes Cream', 'Skincare', 'Eye Cream', 799, 999, 'jar'],
  ['Shea Body Lotion', 'Skincare', 'Body Lotion', 549, 699, 'pump'],
  ['Rose Body Wash', 'Skincare', 'Body Wash', 399, 0, 'pump'],
  ['Coffee Body Scrub', 'Skincare', 'Body Scrub', 599, 0, 'jar'],
  ['Nourishing Hand Cream', 'Skincare', 'Hand Cream', 249, 0, 'tube'],
  ['Hyaluronic Serum', 'Skincare', 'Serum', 1099, 0, 'dropper'],
  ['Mattifying Sunscreen SPF 30', 'Skincare', 'Sunscreen', 599, 0, 'tube'],
  ['Silk Protein Shampoo', 'Hair Care', 'Shampoo', 449, 0, 'pump'],
  ['Anti-Dandruff Shampoo', 'Hair Care', 'Shampoo', 399, 0, 'pump'],
  ['Smooth Repair Conditioner', 'Hair Care', 'Conditioner', 449, 0, 'pump'],
  ['Deep Repair Hair Mask', 'Hair Care', 'Hair Mask', 699, 899, 'jar'],
  ['Strong Hold Hair Gel', 'Hair Care', 'Hair Gel', 249, 0, 'jar'],
  ['Flexi Hold Hair Spray', 'Hair Care', 'Hair Spray', 349, 0, 'spray'],
  ['Onion Hair Oil', 'Hair Care', 'Hair Oil', 499, 0, 'bottle'],
  ['Midnight Jasmine Perfume', 'Fragrance', 'Perfume', 1999, 2499, 'spray'],
  ['Floral Bloom Eau de Toilette', 'Fragrance', 'Perfume', 1499, 0, 'spray'],
  ['Fresh Roll-On Deodorant', 'Fragrance', 'Deodorant', 249, 0, 'bottle'],
  ['Vanilla Body Mist', 'Fragrance', 'Body Mist', 399, 0, 'spray'],
  ['Royal Rose Attar', 'Fragrance', 'Attar', 899, 0, 'bottle'],
  ['Blending Sponge Set', 'Beauty Tools', 'Sponges', 299, 0, 'box'],
  ['Eyelash Curler', 'Beauty Tools', 'Eyelash Curlers', 349, 0, 'brush'],
  ['Rose Quartz Face Roller', 'Beauty Tools', 'Face Rollers', 799, 0, 'roller'],
  ['Nano Facial Steamer', 'Beauty Tools', 'Facial Steamers', 1999, 0, 'dryer'],
  ['Ionic Hair Dryer', 'Beauty Tools', 'Hair Dryers', 2499, 3299, 'dryer'],
  ['Ceramic Hair Straightener', 'Beauty Tools', 'Straighteners', 1899, 0, 'dryer'],
  ['Bridal Makeup Kit', 'Beauty Kits', 'Makeup Kits', 4999, 6499, 'box'],
  ['Travel Beauty Kit', 'Beauty Kits', 'Travel Kits', 999, 0, 'box'],
  ['Festive Gift Set', 'Beauty Kits', 'Gift Sets', 1799, 2299, 'box'],
]
const KS = {
  pump: [
    ['100 ml', 0.6],
    ['250 ml', 1],
  ],
  tube: [
    ['30 g', 0.6],
    ['60 g', 1],
  ],
  jar: [
    ['50 g', 1],
    ['100 g', 1.7],
  ],
  bottle: [
    ['30 ml', 0.6],
    ['60 ml', 1],
  ],
  spray: [
    ['50 ml', 0.6],
    ['100 ml', 1],
  ],
  dropper: [
    ['15 ml', 0.6],
    ['30 ml', 1],
  ],
}
const STK = [24, 35, 18, 3, 40, 12, 0, 27, 8, 45]
const BUL = {
  Makeup: [
    'Rich, blendable colour',
    'Comfortable for all-day wear',
    'Easy to apply and remove',
    'Dermatologically tested',
  ],
  Skincare: [
    'Gentle on the skin',
    'Suitable for daily use',
    'Lightweight, non-greasy feel',
    'Dermatologically tested',
  ],
  'Hair Care': [
    'Leaves hair soft and manageable',
    'Easy to rinse',
    'Suitable for regular use',
    'Pleasant fragrance',
  ],
  Fragrance: [
    'Long-lasting scent',
    'Elegant, travel-friendly bottle',
    'Apply on pulse points',
    'Perfect for gifting',
  ],
  'Beauty Tools': [
    'Durable build quality',
    'Easy to use and clean',
    'Comfortable grip',
    'Great for home and salon use',
  ],
  'Beauty Kits': [
    'Everything in one place',
    'Great for gifting',
    'Carefully selected products',
    'Travel friendly',
  ],
}
G.forEach(([name, cat, sub, price, old, kind], i) => {
  const id = 13 + i
  const p = {
    id,
    name,
    cat,
    sub,
    price,
    rating: Number((4 + ((i * 3) % 9) / 10).toFixed(1)),
    stock: STK[i % STK.length],
    img: art(kind, i),
  }
  if (old) p.old = old
  const s = KS[kind] || [['Standard', 1]]
  p.sizes = s.map(([l, m]) => ({l, price: rp(price, m), old: old ? rp(old, m) : undefined}))
  p.defSize = (s.find(x => x[1] === 1) || s[0])[0]
  products.push(p)
  revCount[id] = 20 + ((i * 13) % 140)
  info[id] = {
    desc: `${name} brings salon-quality care to your everyday routine, with a comfortable feel and a beautiful finish.`,
    bullets: BUL[cat],
    type: 'All skin types',
    qty: p.defSize,
  }
})
// ---------- stock helpers
export const isOut = p => (p.stock ?? 1) <= 0
export const isLow = p => (p.stock ?? 99) > 0 && (p.stock ?? 99) <= 5
// ---------- admin edits are saved in the browser (replace with API calls when a backend exists)
const REAL = {
  'Festive Gift Set': A.p1,
  'Travel Beauty Kit': A.p2,
  'Bridal Makeup Kit': A.p3,
  'Ceramic Hair Straightener': A.p4,
  'Ionic Hair Dryer': A.p5,
  'Nano Facial Steamer': A.p6,
  'Rose Quartz Face Roller': A.p7,
  'Eyelash Curler': A.p8,
  'Blending Sponge Set': A.p9,
  'Royal Rose Attar': A.p10,
  'Vanilla Body Mist': A.p11,
  'Fresh Roll-On Deodorant': A.p12,
  'Floral Bloom Eau de Toilette': A.p13,
  'Midnight Jasmine Perfume': A.p14,
  'Onion Hair Oil': A.p15,
  'Flexi Hold Hair Spray': A.p16,
  'Strong Hold Hair Gel': A.p17,
  'Deep Repair Hair Mask': A.p18,
  'Smooth Repair Conditioner': A.p19,
  'Anti-Dandruff Shampoo': A.p20,
  'Silk Protein Shampoo': A.p21,
  'Mattifying Sunscreen SPF 30': A.p22,
  'Hyaluronic Serum': A.p23,
  'Nourishing Hand Cream': A.p24,
  'Coffee Body Scrub': A.p25,
  'Rose Body Wash': A.p26,
  'Shea Body Lotion': A.p27,
  'Bright Eyes Cream': A.p28,
  'Sheet Mask Pack of 5': A.p29,
  'Clay Detox Mask': A.p30,
  'Neem Purifying Face Wash': A.p31,
  'Gentle Foaming Cleanser': A.p32,
  'Pastel Nail Polish Set': A.p33,
  'Gel Finish Nail Polish': A.p34,
  'Berry Lip Balm': A.p35,
  'Glossy Shine Lip Gloss': A.p36,
  'Velvet Red Lipstick': A.p37,
  'Creamy Matte Lipstick': A.p38,
  'Nude Eyeshadow Palette': A.p39,
  'Smudge-proof Kajal': A.p40,
  'Waterproof Eyeliner': A.p41,
  'Volume Boost Mascara': A.p42,
  'Makeup Brush Set': A.p43,
  'Oil-Control Compact': A.p44,
  'Full Cover Concealer': A.p45,
}
for (let i = 1; i <= 45; i++) {
  if (!A[`p${i}`]) A[`p${i}`] = `${window.location.origin}/uploads/products/catalogue/p${i}.jpg`
}
products.forEach(p => {
  if (REAL[p.name]) p.img = REAL[p.name]
})
const BASE_IMG = new Map(products.map(p => [p.id, p.img]))
const LS_KEY = 'lv_products'
const readStore = () => {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY)) || {}
  } catch (e) {
    return {}
  }
}
const writeStore = s => {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(s))
    return true
  } catch (e) {
    return false
  }
}
const applyInfo = p => {
  const o = info[p.id] || {}
  info[p.id] = {
    desc: p.desc || o.desc || '',
    bullets: p.bullets || o.bullets || [],
    type: p.type || o.type || 'All skin types',
    qty: p.defSize,
  }
}
;(() => {
  const s = readStore()
  ;(s.removed || []).forEach(id => {
    const i = products.findIndex(p => p.id === id)
    if (i >= 0) products.splice(i, 1)
  })
  Object.entries(s.patch || {}).forEach(([id, pt]) => {
    const p = products.find(x => x.id === Number(id))
    if (p) {
      Object.assign(p, {...pt, ...(pt.img ? {} : {img: p.img})})
      applyInfo(p)
    }
  })
  ;(s.custom || []).forEach(c => {
    if (!products.some(p => p.id === c.id)) {
      products.push(c)
      revCount[c.id] = revCount[c.id] || 0
      applyInfo(c)
    }
  })
})()
export const nextId = () => products.reduce((m, p) => Math.max(m, p.id), 0) + 1
export function upsertProduct(p) {
  const s = readStore()
  const i = products.findIndex(x => x.id === p.id)
  if (i >= 0) Object.assign(products[i], p)
  else {
    products.push(p)
    revCount[p.id] = 0
  }
  applyInfo(p)
  if (p.custom) s.custom = [...(s.custom || []).filter(x => x.id !== p.id), {...p}]
  else {
    const {id, ...rest} = p
    if (rest.img === BASE_IMG.get(p.id)) delete rest.img
    if (!rest.gallery) delete rest.gallery
    s.patch = {...(s.patch || {}), [p.id]: rest}
  }
  return writeStore(s)
}
export function deleteProduct(id) {
  const s = readStore()
  const i = products.findIndex(x => x.id === id)
  const p = products[i]
  if (i >= 0) products.splice(i, 1)
  if (p && p.custom) s.custom = (s.custom || []).filter(x => x.id !== id)
  else s.removed = [...(s.removed || []), id]
  if (s.patch) delete s.patch[id]
  return writeStore(s)
}
export const setStockOf = (id, n) => {
  const p = products.find(x => x.id === id)
  return p ? upsertProduct({...p, stock: n}) : false
}
