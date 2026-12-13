import { useEffect, useState } from 'react';

/** Current time, refreshed so "started" states change without a reload. */
export function useNow(interval = 15000) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(id);
  }, [interval]);
  return now;
}
