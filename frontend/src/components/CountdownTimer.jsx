import { useEffect } from 'react';

import { useCountdown } from '../hooks/useCountdown.js';

// Renders the live countdown for an auction. `onEnd` fires once when it
// reaches zero (e.g. to flip the card / detail view to a closed state).
export default function CountdownTimer({ endTime, closed = false, onEnd, className = '' }) {
  const { ended, text } = useCountdown(endTime);
  const isEnded = closed || ended;

  useEffect(() => {
    if (ended && !closed) onEnd?.();
  }, [ended, closed, onEnd]);

  return (
    <span className={`tabular-nums tracking-[0.06em] ${className}`}>
      {isEnded ? 'Closed' : text}
    </span>
  );
}
