import { useEffect, useState } from 'react';
import { createTags, noFlow, runScan, withValue } from './ladder.js';

const MAX_ELAPSED = 500; // a background tab runs its timer rarely; don't let the ladder's timers jump

/** A controller running `program`: scans it every `scanInterval` ms until paused. */
export function useLadder({ program, tags: declared, scanInterval }) {
  const powerUp = () => ({ tags: createTags(declared), flow: noFlow(program), scans: 0 });
  const [state, setState] = useState(powerUp);
  const [isRunning, setIsRunning] = useState(true);

  const scan = elapsed => setState(({ tags, scans }) => ({ ...runScan(program, tags, elapsed), scans: scans + 1 }));

  useEffect(() => {
    if (!isRunning) return undefined;
    let last = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      scan(Math.min(now - last, MAX_ELAPSED));
      last = now;
    }, scanInterval);
    return () => clearInterval(id);
  }, [isRunning, program, scanInterval]); // eslint-disable-line react-hooks/exhaustive-deps -- scan only reads program

  return {
    ...state,
    isRunning,
    setIsRunning,
    scanOnce: () => scan(scanInterval),
    setTag: (name, value) => setState(old => ({ ...old, tags: withValue(old.tags, name, value) })),
    restart: () => setState(powerUp()),
  };
}
