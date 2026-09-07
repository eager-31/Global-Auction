import { useCallback, useEffect, useState } from 'react';

import { FAVORITES_KEY } from '../config.js';

function read() {
  try {
    return new Set(JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]'));
  } catch {
    return new Set();
  }
}

// Local-only favourites (the backend has no field for them).
export function useFavorites() {
  const [favorites, setFavorites] = useState(read);

  useEffect(() => {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify([...favorites]));
  }, [favorites]);

  const toggle = useCallback((id) => {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const isFavorite = useCallback((id) => favorites.has(id), [favorites]);

  return { isFavorite, toggle };
}
