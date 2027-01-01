/** The current time, updated often enough for minutes to be right. */
import { useEffect, useState } from 'react';

const UPDATE_EVERY = 10_000;

export function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), UPDATE_EVERY);
    return () => clearInterval(timer);
  }, []);
  return now;
}
