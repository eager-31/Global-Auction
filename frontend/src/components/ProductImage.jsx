import { useEffect, useState } from 'react';

import { productImage, productImageFallback } from '../utils/productImage.js';

// Shows the best image for an auction and falls back to the offline SVG if
// the stock photo fails to load.
export default function ProductImage({ auction, className = '', alt }) {
  const primary = productImage(auction);
  const fallback = productImageFallback(auction);
  const [src, setSrc] = useState(primary);

  useEffect(() => {
    setSrc(productImage(auction));
  }, [auction]);

  return (
    <img
      src={src}
      alt={alt ?? auction.title ?? ''}
      loading="lazy"
      decoding="async"
      onError={() => setSrc((current) => (current === fallback ? current : fallback))}
      className={className}
    />
  );
}
