import type { Metadata } from 'next';
import { VoiceAssistantView } from '@/components/admin/voice/VoiceAssistantView';

export const metadata: Metadata = {
  title: 'Voice Assistant',
};

export const dynamic = 'force-dynamic';

export default function VoiceAssistantPage() {
  return <VoiceAssistantView returnTo="/admin/voice-assistant" />;
}
