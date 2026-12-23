/* Tagline, prices, products, sizes and contact details all live here. Prices are samples until launch.
   The browser and the server function (api/fit.js) both read this file. */
globalThis.FITWERZ = {
  tagline: 'Wear the Unexpected',
  // whatsapp: full number with country code, e.g. '91' then the 10 digits. It powers every WhatsApp link.
  contact: { whatsapp: 'YOUR NUMBER', instagram: 'YOUR HANDLE' },
  sizes: ['S', 'M', 'L', 'XL', 'XXL'],
  /* Proposed chart, in inches. `max` is the top of S, M, L, XL, XXL. Waist: trunks and briefs. Chest: vests. */
  sizeChart: { waist: { min: 28, max: [30, 32, 34, 36, 40] }, chest: { min: 34, max: [36, 38, 40, 42, 46] } },
  colors: { Black: '#181a1f', Grey: '#8b9098', White: '#f7f8fa', Navy: '#182544', Assorted: 'linear-gradient(135deg,#182544 33%,#8b9098 33% 66%,#181a1f 66%)' },
  /* Fabric filters: each product lists its keys in `fabric`. The buttons use data-fabric="key". */
  fabrics: { cotton: 'combed cotton', stretch: 'cotton stretch', modal: 'modal blend' },
  products: [
    { id: 'trunk', name: 'Signature Stretch Trunk', category: 'Trunks', price: 399, material: 'Cotton stretch', fabric: ['stretch'], badge: 'Signature E',
      images: { Black: 'sig-black', Grey: 'sig-grey', White: 'sig-white', Navy: 'sig-navy' },
      description: 'A close-fitting trunk with a clean waistband and the three-bar E. Proposed cotton-elastane blend.',
      features: ['Short leg coverage', 'Proposed soft elastic waistband', 'Daily wear and movement'] },
    { id: 'brief', name: 'Core Comfort Brief', category: 'Briefs', price: 299, material: 'Cotton stretch', fabric: ['stretch'], badge: 'Core collection',
      images: { Navy: 'brief-navy' },
      description: 'Classic brief shape with minimal leg coverage and E detailing on the waistband. Proposed cotton stretch.',
      features: ['Classic brief support', 'Low-profile styling', 'Minimal leg coverage'] },
    { id: 'vest', name: 'Everyday Cotton Vest', category: 'Vests', price: 249, material: 'Combed cotton', fabric: ['cotton'], badge: 'Everyday',
      images: { White: 'vest-white' },
      description: 'A classic sleeveless vest with a small E on the chest, proposed in soft combed cotton.',
      features: ['Sleeveless design', 'Proposed combed cotton knit', 'Layers under everyday shirts'] },
    { id: 'pack', name: 'The Essentials Set', category: 'Packs', price: 699, material: 'Cotton essentials', fabric: ['cotton'], badge: '3-piece concept',
      images: { Assorted: 'pack-set' },
      description: 'A proposed gift-ready set with one vest, one brief and one kerchief. Pick each size separately.',
      features: ['One vest, one brief, one kerchief', 'Signature E design', 'Gift-ready packaging concept'] },
    { id: 'modal', name: 'Airsoft Modal Trunk', category: 'Trunks', price: 499, material: 'Modal blend', fabric: ['modal'], badge: 'Proposed premium',
      images: { Black: 'trunk-black', Grey: 'trunk-grey', White: 'trunk-white' },
      description: 'A proposed premium trunk with a named waistband and blue E, in a smooth modal blend. Final fabric is pending.',
      features: ['Smooth modal blend concept', 'Close-fitting short leg', 'Proposed stretch waistband'] },
    { id: 'trio', name: 'Signature Trunks Trio', category: 'Packs', price: 999, material: 'Cotton stretch', fabric: ['stretch'], badge: '3-pack concept',
      images: { Assorted: 'pack-trio' },
      description: 'Three proposed signature trunks in navy, grey and black. The set uses one waist size.',
      features: ['Three trunks', 'Navy, grey and black', 'Signature E emblem'] }
  ]
};
