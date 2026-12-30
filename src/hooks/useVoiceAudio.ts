'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  classifyNoiseLevel,
  listAudioInputDevices,
  requestMicrophoneAccess,
  setStreamMuted,
  startVolumeMeter,
  stopMicrophoneStream,
  type AudioDeviceInfo,
  type VolumeMeterHandle,
} from '@/lib/voice/audio';

export type MicrophonePermissionState = 'idle' | 'requesting' | 'granted' | 'denied';

/**
 * TEMP DIAGNOSTIC - see matching `diag` in src/lib/voice/audio.ts. Remove
 * once root cause of the mic-denied-despite-Allowed report is found.
 */
function diag(step: string, context?: Record<string, unknown>): void {
  console.log(`[voice-diag][useVoiceAudio.start] ${step}`, context ?? '');
}

/**
 * React lifecycle around src/lib/voice/audio.ts's plain browser-API
 * functions: owns the live `MediaStream` and volume-meter handle in refs
 * (neither belongs in state - they are not serialisable and re-rendering on
 * every volume tick would be its own performance bug), and guarantees
 * `stop()` runs on unmount so a visitor navigating away always releases the
 * microphone, not just one who presses "End call".
 */
export function useVoiceAudio() {
  const [permission, setPermission] = useState<MicrophonePermissionState>('idle');
  const [volume, setVolume] = useState(0);
  const [muted, setMuted] = useState(false);
  const [devices, setDevices] = useState<AudioDeviceInfo[]>([]);

  const streamRef = useRef<MediaStream | null>(null);
  const meterRef = useRef<VolumeMeterHandle | null>(null);

  const stop = useCallback(() => {
    meterRef.current?.stop();
    meterRef.current = null;
    stopMicrophoneStream(streamRef.current);
    streamRef.current = null;
    setVolume(0);
  }, []);

  /**
   * Returns the acquired stream directly (or `null` on failure) rather than
   * leaving the caller to read `permission` afterward - `permission` is
   * React state, so a caller's own async closure captured it from whatever
   * render was current when *that call* started, not from the `setPermission`
   * this very invocation just made. Reading it back inline like
   * `await start(); if (permission === 'denied')` silently checks a stale
   * snapshot (confirmed live: a second call attempt in the same widget
   * session read back the *first* attempt's 'denied', even though this
   * attempt's own getUserMedia had just succeeded). The return value has no
   * such lag.
   */
  const start = useCallback(async (deviceId?: string): Promise<MediaStream | null> => {
    setPermission('requesting');
    try {
      const stream = await requestMicrophoneAccess(deviceId);
      diag('requestMicrophoneAccess resolved - returning the real stream to the caller', { streamId: stream.id });
      streamRef.current = stream;
      setStreamMuted(stream, muted);
      meterRef.current = startVolumeMeter(stream, setVolume);
      setPermission('granted');

      // Device labels are only populated post-permission - see
      // listAudioInputDevices's doc comment.
      setDevices(await listAudioInputDevices());
      return stream;
    } catch (error) {
      diag('requestMicrophoneAccess THREW - this is what becomes permission="denied" / a null return', {
        name: error instanceof Error ? error.name : undefined,
        message: error instanceof Error ? error.message : String(error),
        cause: error instanceof Error ? (error as Error & { cause?: unknown }).cause : undefined,
      });
      setPermission('denied');
      return null;
    }
  }, [muted]);

  const toggleMute = useCallback((next?: boolean) => {
    setMuted((prev) => {
      const value = next ?? !prev;
      if (streamRef.current) setStreamMuted(streamRef.current, value);
      return value;
    });
  }, []);

  const switchDevice = useCallback(
    async (deviceId: string) => {
      stop();
      await start(deviceId);
    },
    [start, stop],
  );

  // Belt-and-suspenders: the widget's own "End call" already calls stop(),
  // but a visitor closing the tab or navigating away must never leave a
  // microphone hot.
  useEffect(() => stop, [stop]);

  return {
    permission,
    volume,
    noiseLevel: classifyNoiseLevel(volume),
    muted,
    devices,
    start,
    stop,
    toggleMute,
    switchDevice,
    /**
     * Sprint 5.2: exposed so a `VoiceProvider` (which does not - and must
     * not - request its own microphone) can be handed the exact same
     * stream this hook already owns. A ref, not state, since the whole
     * point of holding the stream in a ref to begin with (see the doc
     * comment above) was to avoid it ever being a render dependency.
     */
    streamRef,
  };
}
