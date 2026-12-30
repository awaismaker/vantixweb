import { useEffect, useLayoutEffect } from 'react';

/**
 * `useLayoutEffect` on the client, `useEffect` on the server.
 *
 * GSAP setup must run before the browser paints — otherwise the first frame
 * shows every element in its final position and then snaps. Using
 * useLayoutEffect directly would warn during server rendering, so we swap it.
 */
export const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
