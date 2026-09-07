import { useEffect, useMemo, useState } from 'react';

import { formatRemaining } from '../utils/format.js';

// Recomputes every second from endTime and stops the interval at zero.
export function useCountdown(endTime) {
  const target = useMemo(() => new Date(endTime).getTime(), [endTime]);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    setNow(Date.now());
    if (Date.now() >= target) return undefined;

    const id = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= target) clearInterval(id);
    }, 1000);

    return () => clearInterval(id);
  }, [target]);

  const remaining = target - now;
  return {
    remaining,
    ended: remaining <= 0,
    text: formatRemaining(remaining),
  };
}
