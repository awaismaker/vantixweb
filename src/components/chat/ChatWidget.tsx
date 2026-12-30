'use client';

import { useCallback, useState } from 'react';
import dynamic from 'next/dynamic';
import { ChatWidgetContext } from './ChatWidgetContext';

const ChatOverlay = dynamic(() => import('./ChatOverlay').then((mod) => mod.ChatOverlay), { ssr: false });

export function ChatWidget({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [startProjectToken, setStartProjectToken] = useState(0);

  const openChat = useCallback(() => {
    setHasOpened(true);
    setOpen(true);
  }, []);

  const startProject = useCallback(() => {
    setHasOpened(true);
    setOpen(true);
    setStartProjectToken((t) => t + 1);
  }, []);

  const closeChat = useCallback(() => setOpen(false), []);

  return (
    <ChatWidgetContext.Provider value={{ openChat, startProject }}>
      {children}

      {/* Floating button removed so it no longer overlaps AIVoiceWidget */}

      {hasOpened && <ChatOverlay open={open} onClose={closeChat} startProjectToken={startProjectToken} />}
    </ChatWidgetContext.Provider>
  );
}