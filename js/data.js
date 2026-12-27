/* Tagline, prices, products, sizes and contact details all live here. Prices are samples until launch.
   The browser and the server function (api/fit.js) both read this file. */
globalThis.FITWERZ = {
  tagline: 'Wear the Unexpected',
  // whatsapp: full number with country code, e.g. '91' then the 10 digits. It powers every WhatsApp link.
  contact: { whatsapp: 'YOUR NUMBER', instagram: 'YOUR HANDLE', website: 'https://www.fitwerz.in/' },
  sizes: ['S', 'M', 'L', 'XL', 'XXL'],
  /* Proposed chart, in inches: [from, to] for S, M, L, XL, XXL. Waist: trunks and briefs. Chest: vests. */
  sizeChart: {
    waist: [[28, 30], [31, 33], [34, 36], [37, 39], [40, 42]],
    chest: [[34, 36], [37, 39], [40, 42], [43, 45], [46, 48]]
  },
  /* Proposed pack savings in percent, by number of pieces. */
  packRates: { 2: 10, 3: 15, 4: 20 },
  /* Fabric filters: a product's `fabric` is one of these keys. The buttons use data-fabric="key". */
  fabrics: { polyamide: 'Polyamide Stretch', micromodal: 'MicroModal Stretch', bamboo: 'Bamboo Blend' },
  /* The client's six products, one colour each. Images are named after the id: assets/img/shop/<id>.webp,
     assets/img/model/<id>-<view>.webp (the views listed in `angles`) and assets/img/micro/<id>.webp.
     `stitch`: the point [x %, y %] the Fabric Microscope pans to for "Stitching". `cut`, `trim`, `use`: compare popup. */
  products: [
    { id: 'stretch-trunk', name: 'Essential Cotton Stretch Trunk', category: 'Trunks', price: 399, fabric: 'polyamide', color: 'Jet Black', hex: '#17191c',
      description: 'A short-length trunk concept with a signature elastic waistband. Proposed Polyamide Stretch fabric.',
      angles: ['front', 'right', 'back', 'left'], stitch: [46, 89], cut: 'Short-leg trunk', trim: 'Signature elastic waistband', use: 'Everyday stretch basics' },
    { id: 'modal-trunk', name: 'Soft Modal Trunk', category: 'Trunks', price: 599, fabric: 'micromodal', color: 'Midnight Navy', hex: '#122344',
      description: 'A smooth-feel trunk concept with a low-profile silver E mark. Proposed MicroModal Stretch fabric.',
      angles: ['front', 'right', 'back', 'left'], stitch: [45, 89], cut: 'Short-leg trunk', trim: 'Signature elastic waistband', use: 'Soft-touch daily essentials' },
    { id: 'stretch-brief', name: 'Essential Cotton Stretch Brief', category: 'Briefs', price: 299, fabric: 'polyamide', color: 'Jet Black', hex: '#17191c',
      description: 'A classic brief silhouette with a signature waistband. Proposed Polyamide Stretch fabric.',
      angles: ['front', 'right', 'back', 'left'], stitch: [65, 72], cut: 'Classic brief', trim: 'Elastic waistband and leg binding', use: 'Classic everyday innerwear' },
    { id: 'combed-brief', name: 'Essential Combed Cotton Brief', category: 'Briefs', price: 279, fabric: 'bamboo', color: 'Ivory White', hex: '#f2f1e9',
      description: 'An everyday white brief concept with a contrasting black E emblem. Proposed Bamboo Blend fabric.',
      angles: ['front', 'right', 'left'], stitch: [67, 71], cut: 'Classic brief', trim: 'Elastic waistband and tonal leg binding', use: 'Bamboo Blend daily basics' },
    { id: 'rib-vest', name: 'Essential Cotton Rib Vest', category: 'Vests', price: 349, fabric: 'bamboo', color: 'White', hex: '#fcfcfc',
      description: 'A sleeveless rib-knit vest concept with a clean scoop neck and subtle chest emblem.',
      angles: ['front', 'right', 'back', 'left'], stitch: [88, 38], cut: 'Sleeveless scoop-neck vest', trim: 'Rib-knit neck and armhole binding', use: 'Everyday layering' },
    { id: 'crew-vest', name: 'Flex Crew Neck Vest', category: 'Vests', price: 499, fabric: 'polyamide', color: 'Charcoal', hex: '#353941',
      description: 'A short-sleeve crew-neck vest concept with a refined silver chest emblem. Proposed Polyamide Stretch fabric.',
      angles: ['front', 'right', 'back', 'left'], stitch: [71, 83], cut: 'Short-sleeve crew-neck vest', trim: 'Crew neckline and sleeve hems', use: 'Flexible layering' }
  ]
};

/* The size for a measurement in inches, or null outside the chart. kind: 'waist' or 'chest'.
   A value between two ranges (30.5) takes the smaller size. */
globalThis.FITWERZ.recommendedSize = (kind, n) => {
  if (!Number.isFinite(n) || n <= 0) return null;
  const { sizes, sizeChart } = globalThis.FITWERZ, cut = sizeChart[kind];
  const found = cut.findIndex((r, i) => n >= r[0] && n < (i === cut.length - 1 ? r[1] + .01 : cut[i + 1][0]));
  return found < 0 ? null : sizes[found];
};
