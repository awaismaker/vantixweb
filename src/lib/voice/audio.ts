/**
 * Microphone and volume-metering utilities.
 *
 * Plain browser APIs (`getUserMedia`, `AudioContext`) - there is no server
 * equivalent of "which microphone is plugged in", so despite living
 * alongside the rest of the voice architecture conceptually, this cannot be
 * part of src/server/voice/. Every export here only ever runs in a
 * component's effect, never during render and never on the server.
 */

export type AudioDeviceInfo = {
  deviceId: string;
  label: string;
};

export class MicrophonePermissionError extends Error {
  constructor(cause?: unknown) {
    super('Microphone access was denied or is unavailable.');
    this.name = 'MicrophonePermissionError';
    this.cause = cause;
  }
}

/**
 * TEMP DIAGNOSTIC (investigating: real Chrome shows mic permission Allowed +
 * live input meter, yet the app reports "Microphone access was denied").
 * Logs every step around the actual `getUserMedia()` call so the real
 * browser-level error (name/message/constructor), not the generic wrapper
 * message, is visible in the console. Remove once root cause is found.
 */
function diag(step: string, context?: Record<string, unknown>): void {
  console.log(`[voice-diag][getUserMedia] ${step}`, context ?? '');
}

/** Prompts for microphone access and returns the resulting stream. Throws `MicrophonePermissionError` on denial or an unsupported browser. */
export async function requestMicrophoneAccess(deviceId?: string): Promise<MediaStream> {
  diag('pre-check', {
    hasNavigator: typeof navigator !== 'undefined',
    hasMediaDevices: typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices),
    hasGetUserMedia: typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia),
    isSecureContext: typeof window !== 'undefined' ? window.isSecureContext : undefined,
    origin: typeof window !== 'undefined' ? window.location.origin : undefined,
    deviceId: deviceId ?? '(default device)',
  });

  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    diag('FAILED before calling getUserMedia() - mediaDevices/getUserMedia is unavailable in this context');
    throw new MicrophonePermissionError(new Error('getUserMedia is not supported in this browser.'));
  }

  diag('calling navigator.mediaDevices.getUserMedia() now');
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: deviceId ? { deviceId: { exact: deviceId } } : true,
    });
  } catch (error) {
    diag('getUserMedia() REJECTED - this is the real browser-level error, before any wrapping', {
      name: error instanceof Error ? error.name : undefined,
      message: error instanceof Error ? error.message : String(error),
      constructorName: (error as { constructor?: { name?: string } } | null)?.constructor?.name,
    });
    throw new MicrophonePermissionError(error);
  }

  diag('getUserMedia() RESOLVED', {
    streamId: stream.id,
    audioTrackCount: stream.getAudioTracks().length,
    tracks: stream.getAudioTracks().map((track) => ({
      id: track.id,
      label: track.label,
      readyState: track.readyState,
      enabled: track.enabled,
      muted: track.muted,
    })),
  });
  return stream;
}

/**
 * Lists audio input devices. Labels are empty strings until permission has
 * been granted at least once in this browser (a platform privacy
 * restriction, not a bug here) - call this again after
 * `requestMicrophoneAccess` resolves to get real labels.
 */
export async function listAudioInputDevices(): Promise<AudioDeviceInfo[]> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) return [];

  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices
    .filter((d) => d.kind === 'audioinput')
    .map((d, i) => ({ deviceId: d.deviceId, label: d.label || `Microphone ${i + 1}` }));
}

/** Enables/disables every audio track on the stream - the standard way to mute without tearing down the connection. */
export function setStreamMuted(stream: MediaStream, muted: boolean): void {
  for (const track of stream.getAudioTracks()) track.enabled = !muted;
}

/** Stops every track and releases the hardware. Call on unmount and on "end call" alike - it is always safe to call twice. */
export function stopMicrophoneStream(stream: MediaStream | null | undefined): void {
  stream?.getTracks().forEach((track) => track.stop());
}

export type NoiseLevel = 'silent' | 'quiet' | 'normal' | 'loud';

export function classifyNoiseLevel(level: number): NoiseLevel {
  if (level < 0.05) return 'silent';
  if (level < 0.25) return 'quiet';
  if (level < 0.65) return 'normal';
  return 'loud';
}

export type VolumeMeterHandle = {
  stop: () => void;
};

/**
 * Streams a 0-1 volume level from a live microphone stream via
 * `requestAnimationFrame`, so it stops drawing frames (and burning battery)
 * the instant the tab is hidden - the same platform behaviour the admin
 * dashboard's count-up numbers rely on, applied here on purpose rather than
 * fought.
 */
export function startVolumeMeter(stream: MediaStream, onLevel: (level: number) => void): VolumeMeterHandle {
  const AudioContextCtor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextCtor) return { stop: () => {} };

  const context = new AudioContextCtor();
  const source = context.createMediaStreamSource(stream);
  const analyser = context.createAnalyser();
  analyser.fftSize = 512;
  analyser.smoothingTimeConstant = 0.8;
  source.connect(analyser);

  const buffer = new Uint8Array(analyser.frequencyBinCount);
  let frameId: number | null = null;
  let stopped = false;

  function tick() {
    if (stopped) return;
    analyser.getByteTimeDomainData(buffer);

    // RMS of the (centred) waveform - a steadier signal than a raw peak,
    // which spikes on a single loud sample and reads as flickery.
    let sumSquares = 0;
    for (const value of buffer) {
      const centred = (value - 128) / 128;
      sumSquares += centred * centred;
    }
    const rms = Math.sqrt(sumSquares / buffer.length);
    onLevel(Math.min(1, rms * 4));

    frameId = requestAnimationFrame(tick);
  }
  frameId = requestAnimationFrame(tick);

  return {
    stop: () => {
      stopped = true;
      if (frameId !== null) cancelAnimationFrame(frameId);
      source.disconnect();
      analyser.disconnect();
      void context.close();
    },
  };
}
