// Image for a listing: its own imageUrl, else a category-matched stock photo,
// else the SVG from productImageFallback() (used on <img> load error).
// Category is inferred from title + description since the backend has none.

const CATEGORIES = [
  {
    key: 'watch', label: 'Watches', accent: '#c6a15b', photo: 'wristwatch,watch',
    keywords: ['watch', 'chronograph', 'rolex', 'omega', 'seiko', 'patek', 'tag heuer', 'timepiece', 'wristwatch', 'casio', 'tissot'],
    icon: `<circle cx='12' cy='12' r='6'/><polyline points='12 9 12 12 13.6 13.4'/><path d='M9 3.6 8.6 6'/><path d='M15 3.6 15.4 6'/><path d='M9 20.4 8.6 18'/><path d='M15 20.4 15.4 18'/>`,
  },
  {
    key: 'phone', label: 'Phones', accent: '#6f8fb0', photo: 'smartphone',
    keywords: ['iphone', 'smartphone', 'phone', 'pixel', 'galaxy s', 'galaxy note', 'oneplus', 'android phone', 'ipad', 'tablet'],
    icon: `<rect x='6' y='2' width='12' height='20' rx='2.6'/><line x1='10.5' y1='18.5' x2='13.5' y2='18.5'/>`,
  },
  {
    key: 'laptop', label: 'Laptops', accent: '#8a94a6', photo: 'laptop',
    keywords: ['laptop', 'macbook', 'notebook', 'thinkpad', 'chromebook', 'ultrabook', 'zenbook', 'xps'],
    icon: `<rect x='3' y='4.5' width='18' height='12' rx='1.6'/><path d='M1.5 19.5h21'/><path d='M2 19.5 3.6 16.5h16.8L22 19.5'/>`,
  },
  {
    key: 'camera', label: 'Cameras', accent: '#b08968', photo: 'camera,dslr',
    keywords: ['camera', 'dslr', 'mirrorless', 'canon', 'nikon', 'leica', 'fujifilm', 'gopro', 'rangefinder', 'lens', 'sony a7'],
    icon: `<path d='M3 8h3l2-2.6h8L18 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z'/><circle cx='12' cy='13' r='3.6'/>`,
  },
  {
    key: 'headphones', label: 'Audio', accent: '#9b7bb0', photo: 'headphones',
    keywords: ['headphone', 'headphones', 'earbuds', 'airpods', 'earphone', 'headset', 'bose', 'sony wh'],
    icon: `<path d='M4 14v-1a8 8 0 0 1 16 0v1'/><rect x='2.5' y='13.5' width='4.5' height='6.5' rx='1.6'/><rect x='17' y='13.5' width='4.5' height='6.5' rx='1.6'/>`,
  },
  {
    key: 'speaker', label: 'Audio', accent: '#9b7bb0', photo: 'speaker,hifi',
    keywords: ['speaker', 'soundbar', 'hi-fi', 'hifi', 'turntable', 'record player', 'amplifier'],
    icon: `<rect x='6' y='2.5' width='12' height='19' rx='2'/><circle cx='12' cy='15' r='3.2'/><circle cx='12' cy='7' r='1.4'/>`,
  },
  {
    key: 'sneakers', label: 'Sneakers', accent: '#c98a5b', photo: 'sneakers,shoes',
    keywords: ['sneaker', 'sneakers', 'trainers', 'jordan', 'yeezy', 'air max', 'nike', 'adidas', 'shoe', 'shoes'],
    icon: `<path d='M2 16.4c0-1.2.7-2 1.9-2.2l4.1-.8 3.5-3 2 2 6.1 1.4c1.4.3 2.4 1 2.4 2.6V18a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z'/><path d='m8 13.5 1.6 1.6M11.5 11l1.6 1.6'/>`,
  },
  {
    key: 'jewelry', label: 'Jewelry', accent: '#cf9bb0', photo: 'jewelry,ring',
    keywords: ['jewelry', 'jewellery', 'ring', 'necklace', 'bracelet', 'diamond', 'earring', 'pendant', 'gemstone', 'sapphire', 'emerald'],
    icon: `<path d='M6 4h12l3.5 5-9.5 11L2.5 9z'/><path d='M2.5 9h19'/><path d='M9.5 4 8 9l4 11 4-11-1.5-5'/>`,
  },
  {
    key: 'car', label: 'Motoring', accent: '#b0564f', photo: 'sportscar,car',
    keywords: ['car', 'porsche', 'ferrari', 'tesla', 'mustang', 'automobile', 'coupe', 'roadster', 'mercedes', 'bmw', 'audi', 'vehicle'],
    icon: `<path d='M3 13 5 7.5A2 2 0 0 1 6.9 6h10.2a2 2 0 0 1 1.9 1.5L21 13'/><path d='M2.5 13h19a1 1 0 0 1 1 1v3.5a.5.5 0 0 1-.5.5H19M5 18H2.5a.5.5 0 0 1-.5-.5V14a1 1 0 0 1 1-1'/><circle cx='7.5' cy='18' r='2'/><circle cx='16.5' cy='18' r='2'/><path d='M9.5 18h5'/>`,
  },
  {
    key: 'bike', label: 'Cycling', accent: '#6f9f8a', photo: 'bicycle',
    keywords: ['bike', 'bicycle', 'e-bike', 'road bike', 'mountain bike', 'cycle'],
    icon: `<circle cx='6' cy='16' r='3.6'/><circle cx='18' cy='16' r='3.6'/><path d='M6 16 10 8h5l2.8 8M10 8l1.6 8M14.5 8H17'/>`,
  },
  {
    key: 'gaming', label: 'Gaming', accent: '#7b8fd6', photo: 'videogame,console',
    keywords: ['playstation', 'ps5', 'xbox', 'nintendo', 'switch', 'console', 'gaming', 'steam deck', 'game boy'],
    icon: `<path d='M7.5 8h9a4 4 0 0 1 3.9 3.1l.8 4.4a2.2 2.2 0 0 1-4 1.4L14.5 15h-5l-2.7 1.9a2.2 2.2 0 0 1-4-1.4l.8-4.4A4 4 0 0 1 7.5 8z'/><path d='M7 11.4v2M6 12.4h2'/>`,
  },
  {
    key: 'art', label: 'Art', accent: '#6f9f8a', photo: 'painting,art',
    keywords: ['art', 'painting', 'sculpture', 'canvas', 'artwork', 'lithograph', 'portrait', 'abstract', 'print'],
    icon: `<rect x='3' y='4' width='18' height='16' rx='1.6'/><circle cx='8.5' cy='9.5' r='1.6'/><path d='m21 15.5-4.5-4.5-4 4-2-2L6 16.5'/>`,
  },
  {
    key: 'furniture', label: 'Design', accent: '#a98b63', photo: 'furniture,chair',
    keywords: ['chair', 'sofa', 'lounge chair', 'table', 'desk', 'furniture', 'stool', 'cabinet', 'eames', 'lamp', 'rosewood'],
    icon: `<path d='M4 11V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3'/><path d='M3.5 12a2 2 0 0 1 2 2v3h13v-3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v5H1.5v-5a2 2 0 0 1 2-2z'/><path d='M5 20v1.5M19 20v1.5'/>`,
  },
  {
    key: 'fashion', label: 'Fashion', accent: '#c07f9b', photo: 'handbag,fashion',
    keywords: ['jacket', 'coat', 'handbag', 'purse', 'dress', 'fashion', 'louis vuitton', 'gucci', 'hermes', 'scarf', 'sunglasses', 'wallet', 'bag'],
    icon: `<path d='M8 4 5 6 3 9l3 2 1-1.5V20a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V9.5L18 11l3-2-2-3-3-2a3 3 0 0 1-8 0z'/>`,
  },
  {
    key: 'instrument', label: 'Instruments', accent: '#b5794f', photo: 'guitar',
    keywords: ['guitar', 'violin', 'piano', 'saxophone', 'trumpet', 'instrument', 'fender', 'gibson', 'synthesizer', 'drum'],
    icon: `<circle cx='9' cy='15' r='5'/><circle cx='9' cy='15' r='1.7'/><path d='m12.6 11.4 6.4-6.4 2 2-6.4 6.4M18 4l2 2'/>`,
  },
  {
    key: 'book', label: 'Books', accent: '#9a8f6a', photo: 'book,rare',
    keywords: ['book', 'first edition', 'manuscript', 'novel', 'comic', 'magazine', 'rare book'],
    icon: `<path d='M5 3h13a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H6a2 2 0 0 0 0 4h12'/><path d='M9 7h6'/>`,
  },
  {
    key: 'coin', label: 'Coins', accent: '#c6a15b', photo: 'coin,gold',
    keywords: ['coin', 'bullion', 'numismatic', 'sovereign', 'krugerrand', 'silver dollar'],
    icon: `<circle cx='12' cy='12' r='8'/><circle cx='12' cy='12' r='4.4'/><path d='M12 4v2M12 18v2M4 12h2M18 12h2'/>`,
  },
  {
    key: 'drone', label: 'Drones', accent: '#7f97a8', photo: 'drone,quadcopter',
    keywords: ['drone', 'quadcopter', 'dji', 'uav'],
    icon: `<rect x='9' y='9' width='6' height='6' rx='1'/><circle cx='5' cy='5' r='2.6'/><circle cx='19' cy='5' r='2.6'/><circle cx='5' cy='19' r='2.6'/><circle cx='19' cy='19' r='2.6'/><path d='m7 7 2 2M17 7l-2 2M7 17l2-2M17 17l-2-2'/>`,
  },
  {
    key: 'electronics', label: 'Electronics', accent: '#7d97a6', photo: 'gadget,technology',
    keywords: ['electronics', 'gadget', 'monitor', 'keyboard', 'router', 'television', 'tv', 'smart home', 'device', 'processor', 'gpu'],
    icon: `<rect x='7' y='7' width='10' height='10' rx='1.6'/><path d='M10 4v3M14 4v3M10 17v3M14 17v3M4 10h3M4 14h3M17 10h3M17 14h3'/>`,
  },
  {
    key: 'collectible', label: 'Collectibles', accent: '#c6a15b', photo: 'antique,collectible',
    keywords: [],
    icon: `<path d='M13.4 5.4 18.6 10.6M11 8l5 5M14 3l7 7M8.6 11 3.4 16.2a2.1 2.1 0 0 0 3 3L11.6 14M4 21h8'/>`,
  },
];

const DEFAULT = CATEGORIES[CATEGORIES.length - 1];

export function detectCategory(...parts) {
  const text = parts.join(' ').toLowerCase();
  for (const cat of CATEGORIES) {
    if (cat.keywords.some((k) => text.includes(k))) return cat;
  }
  return DEFAULT;
}

export function categoryLabel(...parts) {
  return detectCategory(...parts).label;
}

export function categoryKey(...parts) {
  return detectCategory(...parts).key;
}

function hashInt(str) {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h) % 100000;
}

const svgCache = new Map();

function svgFor(cat) {
  if (svgCache.has(cat.key)) return svgCache.get(cat.key);
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 600'>` +
    `<defs>` +
      `<linearGradient id='bg' x1='0' y1='0' x2='0.4' y2='1'>` +
        `<stop offset='0' stop-color='#241c11'/><stop offset='1' stop-color='#0c0906'/>` +
      `</linearGradient>` +
      `<radialGradient id='gl' cx='0.5' cy='0.42' r='0.75'>` +
        `<stop offset='0' stop-color='${cat.accent}' stop-opacity='0.30'/>` +
        `<stop offset='0.6' stop-color='${cat.accent}' stop-opacity='0.06'/>` +
        `<stop offset='1' stop-color='${cat.accent}' stop-opacity='0'/>` +
      `</radialGradient>` +
    `</defs>` +
    `<rect width='800' height='600' fill='url(#bg)'/>` +
    `<rect width='800' height='600' fill='url(#gl)'/>` +
    `<ellipse cx='400' cy='452' rx='170' ry='30' fill='#000000' fill-opacity='0.38'/>` +
    `<g transform='translate(400 296) scale(12) translate(-12 -12)' fill='none' ` +
      `stroke='#f3eee2' stroke-opacity='0.94' stroke-width='0.9' ` +
      `stroke-linecap='round' stroke-linejoin='round'>${cat.icon}</g>` +
    `</svg>`;
  const uri = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  svgCache.set(cat.key, uri);
  return uri;
}

export function productImage(auction = {}) {
  if (auction.imageUrl) return auction.imageUrl;
  const cat = detectCategory(auction.title || '', auction.description || '');
  const seed = hashInt(String(auction._id || auction.title || cat.key));
  return `https://loremflickr.com/800/600/${cat.photo}?lock=${seed}`;
}

export function productImageFallback(auction = {}) {
  return svgFor(detectCategory(auction.title || '', auction.description || ''));
}
