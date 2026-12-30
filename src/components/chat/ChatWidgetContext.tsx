'use client';

import { createContext, useContext } from 'react';

/**
 * Lets any marketing component trigger the chat widget without owning chat
 * state itself — ChatWidget is still the only place `open`/`hasOpened`/the
 * project-intake trigger actually live; this just exposes them upward so a
 * button rendered elsewhere on the page (e.g. FinalCta's "Start Your
 * Project") can drive the same overlay instead of a second implementation.
 */
export type ChatWidgetContextValue = {
  /** Opens the chat in its normal landing state — "Chat with our team". */
  openChat: () => void;
  /** Opens the chat and immediately runs the same project-intake flow as the in-chat "Start a project" button. */
  startProject: () => void;
};

export const ChatWidgetContext = createContext<ChatWidgetContextValue | null>(null);

export function useChatWidget(): ChatWidgetContextValue {
  const ctx = useContext(ChatWidgetContext);
  if (!ctx) {
    throw new Error('useChatWidget() was called outside MarketingLayout, where ChatWidget provides it.');
  }
  return ctx;
}
