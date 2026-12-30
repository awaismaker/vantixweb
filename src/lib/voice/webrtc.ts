/**
 * Feature detection for the voice call, checked before requesting a
 * microphone or minting a token - failing this early means a visitor on
 * an unsupported browser gets one clear sentence instead of a confusing
 * failure three steps into the connection attempt.
 */
export type BrowserSupportResult = { supported: true } | { supported: false; reason: string };

export function checkVoiceCallSupport(): BrowserSupportResult {
  if (typeof window === 'undefined') return { supported: false, reason: 'Not running in a browser.' };

  if (!window.RTCPeerConnection) {
    return {
      supported: false,
      reason: 'This browser doesn’t support real-time voice calls. Please try the latest Chrome, Edge, Safari, or Firefox.',
    };
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    return {
      supported: false,
      reason: 'This browser doesn’t support microphone access. Please try the latest Chrome, Edge, Safari, or Firefox.',
    };
  }

  return { supported: true };
}
