'use client';

import { useEffect, useState } from 'react';

function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Elapsed time since `startedAt`, ticking once a second while `active`.
 * Computed from a real timestamp rather than incrementing a counter, so a
 * background tab that misses a few ticks (see the count-up animation's
 * doc comment elsewhere in this codebase for why that happens) still shows
 * the correct duration the moment it becomes visible again.
 */
export function CallTimer({ startedAt, active }: { startedAt: Date | null; active: boolean }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!active || !startedAt) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active, startedAt]);

  const elapsed = startedAt ? Math.max(0, Math.floor((now - startedAt.getTime()) / 1000)) : 0;

  return <span className="tabular-nums">{formatDuration(elapsed)}</span>;
}
