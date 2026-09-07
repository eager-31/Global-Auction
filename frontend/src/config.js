// Same origin as the page; Vite proxies /api, /uploads and /socket.io to the
// Express backend in dev. Override with VITE_API_BASE_URL for a split host.
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

export const TOKEN_KEY = 'ga_token';
export const USER_KEY = 'ga_user';
export const FAVORITES_KEY = 'ga_favs';

export const CATEGORY_CHIPS = [
  { key: 'all', label: 'All lots' },
  { key: 'watch', label: 'Watches' },
  { key: 'phone', label: 'Phones' },
  { key: 'laptop', label: 'Laptops' },
  { key: 'camera', label: 'Cameras' },
  { key: 'sneakers', label: 'Sneakers' },
  { key: 'car', label: 'Motoring' },
];
