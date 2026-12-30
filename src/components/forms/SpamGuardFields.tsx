'use client';

import { useEffect, useState } from 'react';

/**
 * Two invisible fields, added to both public forms, that feed the server-side
 * spam pipeline in src/server/security/spam.ts. Neither changes anything a
 * real visitor sees.
 *
 * Honeypot (`hp_token`): a text input that is present in the DOM but never
 * visible — off-screen, zero height, `aria-hidden` and `tabIndex={-1}` so it
 * is invisible to sighted users, keyboard users and screen readers alike. A
 * bot that blindly fills every input on a page fills this one too; a human
 * never encounters it well enough to type into it. If it arrives non-empty,
 * the server treats the submission as certain spam.
 *
 * Timing (`ts`): the client timestamp when the form mounted, so the server
 * can compute how long elapsed before submission. A script that fetches the
 * page and immediately POSTs the form submits in milliseconds; a human takes
 * at least a few seconds to read and type.
 */
export function SpamGuardFields() {
  const [renderedAt, setRenderedAt] = useState<number | null>(null);

  useEffect(() => {
    setRenderedAt(Date.now());
  }, []);

  return (
    <>
      <div
        aria-hidden="true"
        style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', left: -9999, top: -9999 }}
      >
        <label htmlFor="hp_token">Leave this field blank</label>
        <input id="hp_token" name="hp_token" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>
      <input type="hidden" name="ts" value={renderedAt ?? ''} />
    </>
  );
}
