'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowUp, X } from 'lucide-react';
import { LogoMark } from '@/components/ui/Logo';
import { cn } from '@/lib/utils';
import { renderMarkdownLite } from './markdown-lite';
import type { ChatMessage } from './types';
import {
  ProjectReviewCard,
  isDraftReadyToSubmit,
  EMPTY_PROJECT_DRAFT,
  type ProjectDraft,
  type ProjectSubmissionState,
} from './ProjectReviewCard';

const SUGGESTED_PROMPTS = [
  'Build a website for my business',
  'I need a redesign',
  'How much does a website cost?',
  'Tell me about your services',
];

const START_PROJECT_MESSAGE = "I'd like to start a project.";

const FALLBACK_ERROR = "Sorry, I'm having trouble connecting right now. Please try again in a moment.";

/** How close to the bottom (px) counts as "at the bottom" for auto-scroll purposes. */
const NEAR_BOTTOM_THRESHOLD = 96;

/** Textarea auto-grows up to this height before it scrolls internally instead. */
const TEXTAREA_MAX_HEIGHT = 160;

let nextId = 0;
function createId(prefix: string) {
  nextId += 1;
  return `${prefix}-${nextId}`;
}

type IntakeExtraction = {
  name: string | null;
  email: string | null;
  company: string | null;
  projectType: string | null;
  requirements: string | null;
  timeline: string | null;
  budget: string | null;
  packageName: string | null;
};

/**
 * Sticky merge: a fresh extraction pass runs over the whole transcript every
 * turn, so a field the small local model fails to notice this time round
 * comes back null - that must never blank out a value it already got right
 * earlier. Only a genuinely new, non-empty value overwrites the draft.
 */
function mergeIntakeDraft(previous: ProjectDraft, extracted: IntakeExtraction): ProjectDraft {
  const pick = (next: string | null, prior: string) => (next && next.trim() ? next.trim() : prior);
  const name = pick(extracted.name, previous.name);
  let company = pick(extracted.company, previous.company);
  // Same guard intake-extraction.service.ts applies server-side, repeated
  // here against the merged name specifically because that check only sees
  // one extraction call's own fields - if a turn re-states company but
  // defers name to null (sticky-merged from an earlier turn, as designed),
  // there is nothing in that single response for it to compare against, and
  // "company equals the visitor's own name" would slip through unnoticed.
  if (company && company.trim().toLowerCase() === name.trim().toLowerCase()) {
    company = previous.company;
  }
  return {
    name,
    email: pick(extracted.email, previous.email),
    company,
    projectType: pick(extracted.projectType, previous.projectType),
    requirements: pick(extracted.requirements, previous.requirements),
    timeline: pick(extracted.timeline, previous.timeline),
    budget: pick(extracted.budget, previous.budget),
    packageName: pick(extracted.packageName, previous.packageName),
  };
}

/**
 * Zero-latency, zero-Ollama-dependency backstop for the two fields a plain
 * regex can actually find reliably. Runs synchronously the instant a message
 * is sent, straight off the visitor's own words - never the assistant's - so
 * the two hardest-gating fields (name, email) can never be stuck waiting on
 * a slow or unreachable local model. The LLM extraction pass below still
 * owns everything a regex can't do (requirements, projectType, budget, ...).
 */
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const NAME_PATTERN = /\bmy name(?:'s| is)\s+([a-z][a-z'.-]*(?:\s+[a-z][a-z'.-]*){0,3})/i;

function extractDeterministic(message: string): { email: string | null; name: string | null } {
  const emailMatch = message.match(EMAIL_REGEX);
  const nameMatch = message.match(NAME_PATTERN);
  return {
    email: emailMatch ? emailMatch[0] : null,
    name: nameMatch ? nameMatch[1].trim().replace(/\s+/g, ' ') : null,
  };
}

const SHORT_ACK_PATTERN = /^(yes|yeah|yep|sure|ok|okay|no|nope|nah|thanks|thank you|got it|sounds good|great|cool)[.!]?$/i;

/**
 * Whether a user message is worth folding into the raw-requirements
 * fallback (see rawRequirementsFallback below) - excludes the email turn
 * itself and bare one-word acknowledgements, so the fallback text reads as
 * "what the visitor described wanting," not transcript noise.
 */
function isSubstantiveForRequirements(message: string): boolean {
  const stripped = message.replace(EMAIL_REGEX, '').trim();
  return stripped.length >= 8 && !SHORT_ACK_PATTERN.test(stripped);
}

/**
 * Both /api/chat and /api/chat/extract require every message's `content` to
 * be non-empty (`z.string().min(1)`) - a single empty-content message
 * anywhere in history (e.g. an assistant turn that was cancelled before any
 * token arrived) would otherwise fail that whole request's validation and
 * every turn after it, not just the turn that produced it.
 */
function hasContent(message: { content: string }): boolean {
  return message.content.trim().length > 0;
}

/**
 * Full-viewport chat experience. Conversation history lives only in this
 * component's state - no database, no auth, nothing persisted - so it
 * resets whenever the overlay unmounts. Each turn sends the recent history
 * to POST /api/chat, which streams the model's tokens back as plain text.
 */
export function ChatOverlay({
  open,
  onClose,
  startProjectToken = 0,
}: {
  open: boolean;
  onClose: () => void;
  /** Bumped by ChatWidget's startProject() (e.g. the homepage "Start Your Project" CTA) to trigger the exact same flow as this overlay's own "Start a project" button, without a second implementation. */
  startProjectToken?: number;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [showJumpToBottom, setShowJumpToBottom] = useState(false);
  const [draft, setDraft] = useState<ProjectDraft>(EMPTY_PROJECT_DRAFT);
  const [submission, setSubmission] = useState<ProjectSubmissionState>({ status: 'idle' });
  /** Raw concatenation of substantive visitor messages - a fallback for `draft.requirements` so the review-card gate never depends on the LLM extraction pass successfully summarising anything. Superseded the moment the LLM (or the visitor editing the card) produces real content - see displayDraft below. */
  const [rawRequirementsFallback, setRawRequirementsFallback] = useState('');

  /** What's actually gated/rendered/submitted - `draft` itself stays untouched by the fallback so a later, cleaner LLM summary can still replace it. */
  const displayDraft: ProjectDraft = useMemo(
    () => ({ ...draft, requirements: draft.requirements || rawRequirementsFallback }),
    [draft, rawRequirementsFallback],
  );

  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  /** Set right before a message is appended so the next scroll-effect run jumps to the bottom unconditionally, instead of measuring a scroll position that predates the new content. */
  const forceScrollRef = useRef(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    textareaRef.current?.focus();
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  // Cancel any in-flight generation the moment the overlay closes - no
  // reason to keep a local model generating tokens nobody will see, and it
  // frees the CPU for the next turn. `send` refuses to start a new one while
  // `isStreaming` is true, and this is the only other place a request ends.
  //
  // Deliberately NOT a mount-cleanup effect (`useEffect(() => () => abort(),
  // [])`) as well: `hasOpened` in ChatWidget never resets to false once
  // true, so ChatOverlay is never really unmounted while in use - the only
  // thing that pattern achieved here was a real bug under React Strict
  // Mode's dev-only double-invoke, which runs every effect's cleanup
  // immediately after its first mount to test resilience. That double-invoke
  // was aborting the very first request (e.g. the auto-triggered "Start a
  // project" message from ChatWidget's startProject()) before it could
  // finish, permanently leaving its assistant bubble empty - and an empty
  // message breaks every later turn's validation once it's included in that
  // turn's history (see the `.filter(hasContent)` below, added as a second,
  // independent line of defence against exactly that).
  useEffect(() => {
    if (!open) abortRef.current?.abort();
  }, [open]);

  // Auto-scroll to the newest content, but only while the visitor is
  // already near the bottom - if they have scrolled up to re-read
  // something, streaming tokens should not yank them back down. When that
  // happens, a "New message" pill offers a manual way back instead.
  //
  // "Near the bottom" is measured fresh from the DOM on every run, not from
  // a ref a scroll listener updates - a scroll event and a streamed token
  // can arrive close enough together that a listener-updated ref is still
  // stale when this runs. scrollTop does not move on its own when content
  // is appended below it, so reading it here always reflects the visitor's
  // real position relative to the newly-grown scrollHeight. useLayoutEffect
  // so the jump happens before paint, with no visible flash of the old position.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    if (forceScrollRef.current) {
      forceScrollRef.current = false;
      el.scrollTop = el.scrollHeight;
      setShowJumpToBottom(false);
      return;
    }

    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom < NEAR_BOTTOM_THRESHOLD) {
      el.scrollTop = el.scrollHeight;
      setShowJumpToBottom(false);
    } else if (messages.length > 0) {
      setShowJumpToBottom(true);
    }
  }, [messages]);

  // The review card is driven by `draft`/`submission` state, not `messages`,
  // so it falls outside the scroll effect above - nudge to the bottom
  // whenever it newly becomes eligible to render so it isn't missed off-screen.
  const reviewReady = isDraftReadyToSubmit(displayDraft);
  useEffect(() => {
    if (!reviewReady) return;
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [reviewReady]);

  /** Only hides the pill early if the visitor scrolls back down themselves - the effect above owns every auto-scroll decision. */
  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom < NEAR_BOTTOM_THRESHOLD) setShowJumpToBottom(false);
  }, []);

  const jumpToBottom = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    setShowJumpToBottom(false);
  }, []);

  const resetTextareaHeight = useCallback(() => {
    const el = textareaRef.current;
    if (el) el.style.height = 'auto';
  }, []);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, TEXTAREA_MAX_HEIGHT)}px`;
  }, []);

  /**
   * Guards against overlapping extraction requests piling up on the same
   * single-threaded local Ollama process (the main chat turn already
   * contends with it). If a new trigger arrives mid-request, it is
   * remembered and run once the current one finishes - coalescing any burst
   * of triggers into at most one fresh follow-up, rather than firing one
   * request per trigger.
   */
  const extractionStateRef = useRef<{
    inFlight: boolean;
    pending: { id: string; role: 'user' | 'assistant'; content: string }[] | null;
  }>({ inFlight: false, pending: null });

  const runExtraction = useCallback(async (turns: { id: string; role: 'user' | 'assistant'; content: string }[]) => {
    if (turns.filter(hasContent).length === 0) return;

    if (extractionStateRef.current.inFlight) {
      extractionStateRef.current.pending = turns;
      return;
    }
    extractionStateRef.current.inFlight = true;

    const attempt = async (): Promise<IntakeExtraction | null> => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 40_000);
      try {
        const res = await fetch('/api/chat/extract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: turns.filter(hasContent).map(({ role, content }) => ({ role, content })) }),
          signal: controller.signal,
        });
        if (!res.ok) return null;
        return (await res.json()) as IntakeExtraction;
      } catch {
        return null;
      } finally {
        clearTimeout(timeout);
      }
    };

    // One retry: Ollama contention or a transient timeout must not
    // permanently strand the draft one field short of the review-card gate.
    // A failure here still never touches `draft` - mergeIntakeDraft only
    // ever runs on an actual result, so the existing draft is left exactly
    // as it was.
    let result = await attempt();
    if (!result) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      result = await attempt();
    }
    if (result) {
      setDraft((prev) => mergeIntakeDraft(prev, result));
    }

    extractionStateRef.current.inFlight = false;
    const next = extractionStateRef.current.pending;
    extractionStateRef.current.pending = null;
    if (next) void runExtraction(next);
  }, []);

  const submitProjectRequest = useCallback(async () => {
    if (submission.status === 'submitting' || submission.status === 'submitted') return;
    setSubmission({ status: 'submitting' });

    try {
      const res = await fetch('/api/project-intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: displayDraft.name,
          email: displayDraft.email,
          company: displayDraft.company || undefined,
          message: displayDraft.requirements,
          budget: displayDraft.budget || undefined,
          projectType: displayDraft.projectType || undefined,
          timeline: displayDraft.timeline || undefined,
          packageName: displayDraft.packageName || undefined,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; leadId?: string; error?: string };

      if (!res.ok || !data.ok || !data.leadId) {
        setSubmission({
          status: 'error',
          message: data.error || 'Something went wrong while submitting your project request. Please try again.',
        });
        return;
      }

      setSubmission({ status: 'submitted', leadId: data.leadId });
      forceScrollRef.current = true;
      setMessages((prev) => [
        ...prev,
        {
          id: createId('assistant'),
          role: 'assistant',
          content: 'Your project request has been submitted successfully. Our team will be in touch shortly.',
        },
      ]);
    } catch {
      setSubmission({
        status: 'error',
        message: 'Something went wrong while submitting your project request. Please try again.',
      });
    }
  }, [displayDraft, submission.status]);

  const send = useCallback(
    async (raw: string) => {
      const content = raw.trim();
      if (!content || isStreaming) return;

      // Deterministic pass, straight off the visitor's own message, before
      // any network call - this is the source of truth requirement #2 asks
      // for, and it works even if Ollama is completely unreachable.
      const { email: detEmail, name: detName } = extractDeterministic(content);
      if (detEmail || detName) {
        setDraft((prev) => ({
          ...prev,
          ...(detName ? { name: detName } : {}),
          ...(detEmail ? { email: detEmail } : {}),
        }));
      }
      if (isSubstantiveForRequirements(content)) {
        setRawRequirementsFallback((prev) => (prev ? `${prev} ${content}` : content));
      }

      const userMessage: ChatMessage = { id: createId('user'), role: 'user', content };
      const assistantId = createId('assistant');
      const history = [...messages, userMessage];

      forceScrollRef.current = true;
      setMessages([...history, { id: assistantId, role: 'assistant', content: '' }]);
      setInput('');
      resetTextareaHeight();
      setIsStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;
      let assistantContent = '';

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: history.filter(hasContent).map(({ role, content: text }) => ({ role, content: text })),
          }),
          signal: controller.signal,
        });

        if (!res.ok || !res.body) {
          let message = FALLBACK_ERROR;
          try {
            const data = (await res.json()) as { error?: string };
            if (data.error) message = data.error;
          } catch {
            // Response wasn't JSON - keep the generic fallback.
          }
          setMessages((prev) => prev.map((m) => (m.id === assistantId ? { ...m, content: message } : m)));
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          if (!chunk) continue;
          assistantContent += chunk;
          setMessages((prev) => prev.map((m) => (m.id === assistantId ? { ...m, content: m.content + chunk } : m)));
        }
      } catch {
        if (controller.signal.aborted) return;
        setMessages((prev) => prev.map((m) => (m.id === assistantId ? { ...m, content: FALLBACK_ERROR } : m)));
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
        setIsStreaming(false);

        // Runs regardless of whether the assistant's own reply succeeded -
        // the user's own words are already known the moment Send was
        // clicked, and a chat-generation failure (timeout, network error)
        // must never also suppress picking up their name/email/requirements
        // for the review card. Not awaited: a slow or unreachable extraction
        // pass must never delay anything the visitor is looking at. Runs
        // over the full transcript (not the same last-10 slice /api/chat
        // itself sends to the model), so a name given many turns ago is
        // never lost to it scrolling out.
        if (!controller.signal.aborted) {
          const turns = assistantContent
            ? [...history, { id: assistantId, role: 'assistant' as const, content: assistantContent }]
            : history;
          void runExtraction(turns);
        }
      }
    },
    [messages, isStreaming, resetTextareaHeight, runExtraction],
  );

  const handleSubmit = useCallback(() => {
    void send(input);
  }, [send, input]);

  /** The one "start a project" action - used by this overlay's own button below AND by startProjectToken, so a homepage CTA and this in-chat button can never drift into two different flows. */
  const beginProjectIntake = useCallback(() => {
    void send(START_PROJECT_MESSAGE);
  }, [send]);

  const lastHandledStartToken = useRef(0);
  useEffect(() => {
    if (!open || !startProjectToken) return;
    if (startProjectToken === lastHandledStartToken.current) return;
    lastHandledStartToken.current = startProjectToken;
    beginProjectIntake();
  }, [open, startProjectToken, beginProjectIntake]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSubmit();
      }
    },
    [handleSubmit],
  );

  const isEmpty = messages.length === 0;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Vantage AI chat"
          initial={{ opacity: 0, scale: reduce ? 1 : 0.98, y: reduce ? 0 : 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: reduce ? 1 : 0.98, y: reduce ? 0 : 10 }}
          transition={{ duration: reduce ? 0 : 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-300 flex flex-col bg-ink"
        >
          <header className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-8">
            <div className="flex items-center gap-3">
              <LogoMark className="size-8" />
              <div className="flex flex-col leading-tight">
                <span className="font-display text-[0.9375rem] font-semibold tracking-[-0.02em] text-bone">
                  Vantage AI
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                  <span className="relative inline-flex size-1.5" aria-hidden>
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-60" />
                    <span className="relative inline-flex size-1.5 rounded-full bg-accent shadow-[0_0_6px_1px_rgba(254,119,67,0.7)]" />
                  </span>
                  Online
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={beginProjectIntake}
                disabled={isStreaming}
                className="hidden items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3.5 py-2 text-sm font-medium text-accent-2 transition-colors hover:bg-accent/15 disabled:cursor-not-allowed disabled:opacity-50 sm:inline-flex"
              >
                Start a project
                <ArrowRight className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close chat"
                className="grid size-10 shrink-0 place-items-center rounded-full border border-line text-muted transition-colors hover:border-line-2 hover:text-bone"
              >
                <X className="size-5" />
              </button>
            </div>
          </header>

          <div className="relative flex-1 overflow-hidden">
            <div ref={scrollRef} onScroll={handleScroll} className="h-full overflow-y-auto px-5 py-6 sm:px-8">
              <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-5">
                {isEmpty ? (
                  <div className="flex flex-1 flex-col items-center justify-center gap-6 py-16 text-center">
                    <div>
                      <span className="text-xs font-medium uppercase tracking-[0.08em] text-accent-2">Vantage AI</span>
                      <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.03em] text-bone sm:text-3xl">
                        How can we help with your next project?
                      </h2>
                      <p className="mt-2 text-[0.9375rem] text-muted">
                        We can help you plan, design, build, and improve your website.
                      </p>
                    </div>
                    <div className="flex flex-wrap justify-center gap-2.5">
                      {SUGGESTED_PROMPTS.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => void send(prompt)}
                          className="rounded-full border border-line bg-ink-2 px-4 py-2.5 text-sm text-muted transition-colors hover:border-line-2 hover:text-bone"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages.map((message) => (
                    <MessageBubble key={message.id} message={message} isStreaming={isStreaming} />
                  ))
                )}

                {isDraftReadyToSubmit(displayDraft) && (
                  <ProjectReviewCard
                    draft={displayDraft}
                    onChange={setDraft}
                    submission={submission}
                    onSubmit={() => void submitProjectRequest()}
                  />
                )}
              </div>
            </div>

            {showJumpToBottom && (
              <button
                type="button"
                onClick={jumpToBottom}
                className="absolute inset-x-0 bottom-4 mx-auto flex w-fit items-center gap-1.5 rounded-full border border-line-2 bg-ink-3/95 px-3.5 py-2 text-xs font-medium text-bone shadow-card backdrop-blur transition-colors hover:bg-ink-4"
              >
                <ArrowRight className="size-3.5 rotate-90" />
                New message
              </button>
            )}
          </div>

          <div className="border-t border-line px-5 py-4 sm:px-8">
            <div className="mx-auto flex w-full max-w-2xl items-end gap-3">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                rows={1}
                placeholder="Message Vantage AI..."
                aria-label="Message Vantage AI"
                style={{ maxHeight: TEXTAREA_MAX_HEIGHT }}
                className="min-h-12 flex-1 resize-none overflow-y-auto rounded-2xl border border-line bg-ink-2 px-4 py-3 text-[0.9375rem] text-bone placeholder:text-muted-2 focus:border-line-2 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!input.trim() || isStreaming}
                aria-label="Send message"
                className="grid size-12 shrink-0 place-items-center rounded-full bg-[linear-gradient(180deg,#ff9764_0%,#fe7743_46%,#ee6531_100%)] text-ink shadow-btn transition-shadow hover:shadow-btn-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
              >
                <ArrowUp className="size-5" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function MessageBubble({ message, isStreaming }: { message: ChatMessage; isStreaming: boolean }) {
  const isUser = message.role === 'user';
  const showTyping = !isUser && isStreaming && message.content.length === 0;

  return (
    <div className={cn('flex', isUser ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'max-w-[85%] rounded-2xl px-4 py-3.5 text-[0.9375rem] leading-relaxed sm:max-w-[75%]',
          isUser
            ? 'whitespace-pre-wrap rounded-br-md bg-[linear-gradient(180deg,#ff9764_0%,#fe7743_46%,#ee6531_100%)] text-ink'
            : 'rounded-bl-md border border-line bg-ink-3 text-bone',
        )}
      >
        {isUser ? message.content : showTyping ? <TypingIndicator /> : renderMarkdownLite(message.content)}
      </div>
    </div>
  );
}

function TypingIndicator() {
  return (
    <span className="inline-flex items-center gap-1.5 py-1" aria-label="Vantage AI is typing">
      <span className="size-1.5 animate-pulse rounded-full bg-muted" style={{ animationDelay: '0ms' }} />
      <span className="size-1.5 animate-pulse rounded-full bg-muted" style={{ animationDelay: '200ms' }} />
      <span className="size-1.5 animate-pulse rounded-full bg-muted" style={{ animationDelay: '400ms' }} />
    </span>
  );
}
