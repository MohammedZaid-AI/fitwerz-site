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
  colors: { Black: '#181a1f', Grey: '#8b9098', White: '#f7f8fa', Navy: '#182544', Assorted: 'linear-gradient(135deg,#182544 33%,#8b9098 33% 66%,#181a1f 66%)' },
  /* Fabric filters: each product lists its keys in `fabric`. The buttons use data-fabric="key". */
  fabrics: { bamboo: 'Bamboo Blend', micromodal: 'MicroModal Stretch', polyamide: 'Polyamide Stretch' },
  products: [
    { id: 'trunk', name: 'Signature Stretch Trunk', category: 'Trunks', price: 399, material: 'Polyamide Stretch', fabric: ['polyamide'], badge: 'Signature E',
      images: { Black: 'sig-black', Grey: 'sig-grey', White: 'sig-white', Navy: 'sig-navy' },
      description: 'A close-fitting trunk with a clean waistband and the three-bar E. Proposed in Polyamide Stretch.',
      features: ['Short leg coverage', 'Proposed soft elastic waistband', 'Daily wear and movement'] },
    { id: 'brief', name: 'Core Comfort Brief', category: 'Briefs', price: 299, material: 'Polyamide Stretch', fabric: ['polyamide'], badge: 'Core collection',
      images: { Navy: 'brief-navy' },
      description: 'Classic brief shape with minimal leg coverage and E detailing on the waistband. Proposed in Polyamide Stretch.',
      features: ['Classic brief support', 'Low-profile styling', 'Minimal leg coverage'] },
    { id: 'vest', name: 'Everyday Cotton Vest', category: 'Vests', price: 249, material: 'Bamboo Blend', fabric: ['bamboo'], badge: 'Everyday',
      images: { White: 'vest-white' },
      description: 'A classic sleeveless vest with a small E on the chest, proposed in Bamboo Blend.',
      features: ['Sleeveless design', 'Proposed Bamboo Blend fabric', 'Layers under everyday shirts'] },
    { id: 'pack', name: 'The Essentials Set', category: 'Packs', price: 699, material: 'Bamboo Blend', fabric: ['bamboo'], badge: '3-piece concept',
      images: { Assorted: 'pack-set' },
      description: 'A proposed gift-ready set with one vest, one brief and one kerchief. Pick each size separately.',
      features: ['One vest, one brief, one kerchief', 'Signature E design', 'Gift-ready packaging concept'] },
    { id: 'modal', name: 'Airsoft Modal Trunk', category: 'Trunks', price: 499, material: 'MicroModal Stretch', fabric: ['micromodal'], badge: 'Proposed premium',
      images: { Black: 'trunk-black', Grey: 'trunk-grey', White: 'trunk-white' },
      description: 'A proposed premium trunk with a named waistband and blue E, in MicroModal Stretch. Final fabric is pending.',
      features: ['MicroModal Stretch concept', 'Close-fitting short leg', 'Proposed stretch waistband'] },
    { id: 'trio', name: 'Signature Trunks Trio', category: 'Packs', price: 999, material: 'Polyamide Stretch', fabric: ['polyamide'], badge: '3-pack concept',
      images: { Assorted: 'pack-trio' },
      description: 'Three proposed signature trunks in navy, grey and black. The set uses one waist size.',
      features: ['Three trunks', 'Navy, grey and black', 'Signature E emblem'] }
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
