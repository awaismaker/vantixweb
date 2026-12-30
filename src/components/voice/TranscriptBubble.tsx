'use client';

import { motion, useReducedMotion } from 'framer-motion';
import type { VoiceSpeaker } from '@/server/voice/types/transcript';
import { cn } from '@/lib/utils';

/**
 * One transcript line, chat-bubble style. Reusable wherever a conversation
 * needs to be displayed - Sprint 5.1 uses it only for the modal's live
 * caption row (see VoiceModal), but the shape (speaker + text, nothing
 * else) is exactly VoiceTranscriptEntry, so a future full transcript view
 * can render a list of these directly.
 */
export function TranscriptBubble({ speaker, text }: { speaker: VoiceSpeaker; text: string }) {
  const prefersReducedMotion = useReducedMotion();
  const isVisitor = speaker === 'VISITOR';

  return (
    <motion.div
      initial={prefersReducedMotion ? undefined : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className={cn('flex', isVisitor ? 'justify-end' : 'justify-start')}
    >
      <p
        className={cn(
          'max-w-[85%] rounded-2xl px-3.5 py-2 text-[0.8125rem] leading-relaxed',
          isVisitor ? 'bg-accent/[0.14] text-bone' : 'border border-line bg-white/[0.03] text-bone/90',
        )}
      >
        {text}
      </p>
    </motion.div>
  );
}
