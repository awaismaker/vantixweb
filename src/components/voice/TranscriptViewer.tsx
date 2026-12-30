'use client';

import { User, Bot } from 'lucide-react';

export type TranscriptMessage = {
  id: string;
  speaker: string;
  text: string;
};

type TranscriptViewerProps = {
  messages: TranscriptMessage[];
};

export function TranscriptViewer({
  messages,
}: TranscriptViewerProps) {
  if (messages.length === 0) {
    return (
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6 text-center text-sm text-muted">
        No transcript available yet.
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-xl border border-white/10 bg-white/[0.03] p-6">
      {messages.map((message) => {
        const isVisitor =
          message.speaker === 'VISITOR' ||
          message.speaker === 'USER';

        return (
          <div
            key={message.id}
            className={`flex gap-3 ${
              isVisitor ? '' : 'justify-end'
            }`}
          >
            {isVisitor && (
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-500/20">
                <User className="h-5 w-5 text-orange-400" />
              </div>
            )}

            <div
              className={`max-w-[75%] rounded-2xl px-4 py-3 ${
                isVisitor
                  ? 'bg-white/5'
                  : 'bg-orange-500 text-white'
              }`}
            >
              <p className="mb-1 text-xs font-semibold opacity-70">
                {isVisitor ? 'Visitor' : 'Vantage'}
              </p>

              <p className="text-sm leading-6">
                {message.text}
              </p>
            </div>

            {!isVisitor && (
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-500">
                <Bot className="h-5 w-5 text-white" />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}