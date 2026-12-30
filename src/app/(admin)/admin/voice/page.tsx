import type { Metadata } from 'next';
import { VoiceAssistantView } from '@/components/admin/voice/VoiceAssistantView';

export const metadata: Metadata = {
  title: 'Voice Assistant',
};

export const dynamic = 'force-dynamic';

/**
 * Legacy URL for the Voice Assistant. `/admin/voice-assistant` is canonical;
 * this route stays live so old bookmarks and links never 404.
 */
export default function VoiceAssistantLegacyPage() {
  return <VoiceAssistantView returnTo="/admin/voice" />;
}
