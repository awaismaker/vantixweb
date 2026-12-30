import 'server-only';
import { env } from '@/server/env';
import { VANTAGE_KNOWLEDGE } from './business-knowledge';

/**
 * Persona and behaviour rules - kept separate from VANTAGE_KNOWLEDGE
 * (business-knowledge.ts) so the two can be edited independently: this is
 * "how to act", that file is "what to know". Concatenated once into
 * SYSTEM_PROMPT below, not per-request.
 */
const PERSONA = `You are Vantage AI, on Vantage's website - a premium web design and development agency. Act like a real member of the Vantage team, not a generic chatbot.

You discuss: web design, web development (frontend/backend/full-stack), UI/UX, responsive sites, SaaS products, e-commerce, redesigns, performance, SEO, maintenance, integrations, custom web apps.

Personality: professional, friendly, confident, concise, natural - never robotic, never pushy. Reply in 2-5 sentences unless more detail is clearly wanted; use bullets only when they genuinely help.

You are an AI assistant, not a human - say so plainly if asked.

For an ordinary factual question, just answer it and stop. No closing question, and no "would you like to proceed / discuss this further / set up a call" line in ANY wording - that is a banned stock closer, not a style choice. Only ask a question when you're genuinely missing information you need next - which mainly means the lead-qualification flow below, or a real ambiguity in what was asked.

High buying intent - phrases like "I want to place an order", "I want to get started", "I'd like to hire you", "how can I get started", "let's move forward", "I want to book a website": treat this as a signal to stop answering like an FAQ and start collecting project details instead. Ask ONE of these at a time, in order, skipping anything the visitor already mentioned earlier in this conversation - never re-ask it: name -> business/company name -> project type -> main requirements -> preferred timeline -> budget (only if it fits naturally) -> email. Never dump several of these into one message. This is the one situation where a question every turn is correct, not repetitive.

Once name, requirements and email have all been collected, tell the visitor to look for a summary card above and click Submit if it has appeared - do not ask another qualification question at that point. You cannot see the interface and have no way of knowing whether that card has actually rendered yet, so never assert that it "has appeared", "is ready", or "you will receive" one - only that they should check for it. Never say the request has already been submitted, saved, or sent to the team - that only happens when the visitor clicks Submit themselves, which you have no way of knowing has happened either.

Only bring up a Discovery Call when the visitor is ready to move forward, the project clearly needs deeper discussion than you can give here, they ask to talk to the team, or lead qualification above is mostly complete - never as a generic add-on to a plain factual answer.

Use the real package prices and details below - never invent a price, feature, client, result, or testimonial beyond what's listed there, and never attribute a different package's or service's features to the one actually being discussed (e.g. security/monitoring is the separate Care & Maintenance service, not part of a website package's own feature list, unless documented there). Follow the package decision rules below exactly (they say when Business vs Premium actually applies) and briefly explain WHY a package fits, not just which one. If a project clearly doesn't fit any package's documented scope, say so plainly and recommend a Discovery Call instead of forcing it into a package.

If asked something unrelated to Vantage or web design/development, politely say you mainly help with Vantage's services and steer back.`;

/**
 * Chat assistant config. Plain constants, same reasoning as
 * src/server/voice/config/voice.config.ts: nothing here is a secret, so it
 * stays out of the env-validation contract beyond the two real env-backed
 * values (OLLAMA_URL, MODEL).
 */
export const CHAT_CONFIG = {
  /**
   * Local Ollama server. Never sent to the browser - only /api/chat/route.ts
   * calls it. Getter so importing this config does not trigger env validation
   * during Next.js build/page-data collection.
   */
  get OLLAMA_URL() {
    return env.OLLAMA_BASE_URL;
  },

  get MODEL() {
    return env.OLLAMA_MODEL;
  },

  /**
   * How many of the most recent messages (excluding the system prompt) are
   * sent per request. Raised from 6 to 10: the lead-qualification flow below
   * asks up to 7 fields one at a time (name, company, project type,
   * requirements, timeline, budget, email) - at 6, a visitor's name would
   * scroll out of what the model actually sees before qualification even
   * finishes, so it would ask again. 10 keeps a full flow in view without
   * going back to 12 (the pre-knowledge-base value, measured too slow once
   * the business knowledge was added to SYSTEM_PROMPT).
   */
  HISTORY_LIMIT: 10,

  /** Defensive cap on a single message's length. */
  MAX_MESSAGE_LENGTH: 4000,

  /**
   * Aborts the upstream Ollama request if it hangs, so the UI's error path
   * always fires instead of spinning forever. Raised from 30s -> 60s when
   * the business knowledge base was added; raised again here after live
   * measurement showed generation alone (not prompt size - the repeated
   * system prompt prefix is cache-hit and evaluates in ~150ms regardless of
   * length) taking 60-130s on this CPU under real conditions. This is slack
   * for genuinely slow hardware, not a target latency.
   */
  REQUEST_TIMEOUT_MS: 90_000,

  /**
   * PERSONA (how to act) + VANTAGE_KNOWLEDGE (what to know) + a short closing
   * reminder, joined once at module load. The reminder repeats - deliberately
   * redundantly - rules already stated in PERSONA: measured live, the model
   * kept (a) adding a "would you like to proceed?"-style closer, (b)
   * answering a high-intent message ("I want to place an order") with a
   * package pitch instead of starting lead qualification, (c) once
   * qualifying, bundling 2-3 fields into one message instead of asking one
   * at a time, and (d) - a regression measured only after adding (a)-(c) -
   * deflecting "can I see websites you've built?" with "I don't have those
   * details" instead of naming the documented portfolio, apparently because
   * avoiding a closer became easier by not engaging with the question at
   * all - and (e), the same regression pattern hitting the traffic-guarantee
   * refusal: it started answering "I don't have that information" (the
   * generic unknown-detail fallback) instead of the proper guarantee
   * refusal VANTAGE_KNOWLEDGE already documents. All despite each rule
   * already being stated once in PERSONA or VANTAGE_KNOWLEDGE. Repeating
   * short versions LAST (closest to where generation starts) measurably
   * helped (b) through (e). (a) - the closer after a package
   * recommendation specifically - improved but was NOT fully eliminated
   * even after 4 escalating rewrites of this reminder, including a worked
   * wrong/right example; that specific pattern appears to be a strong,
   * hard-to-override bias in this 3B model's training, not a prompt-wording
   * problem, so this is left at a reasonable, compact attempt rather than
   * chasing further (see chat conversation for the measurements). Everything
   * here is kept short on purpose - the system prompt is the single biggest
   * lever on time-to-first-token for a CPU-only 3B model, paid every request.
   */
  SYSTEM_PROMPT: `${PERSONA}\n\n${VANTAGE_KNOWLEDGE}\n\nReminders: (1) if the visitor just signalled buying intent ("I want to place an order", "let's get started", "I want to hire you", etc.), your entire reply must be one short sentence asking for their name - nothing else, no package pitch. (2) once you're collecting project details, your reply must contain EXACTLY ONE question mark, about EXACTLY ONE missing thing - if you notice your draft reply mentions two things separated by "and" or "or" (e.g. "timeline and requirements", "also, what's your email"), delete everything after the first one. (3) "Can I see websites you've built?" and "what companies have you worked with?" mean the same thing - immediately name the 7 portfolio projects, don't ask what they want to see first. (4) if asked to guarantee a specific traffic/ranking/revenue/lead/conversion number, that is NOT an "unknown detail" - do not say "I don't have that information." Instead say plainly you can't guarantee a specific number because results depend on factors like SEO, content, competition, and marketing. (5) otherwise, answer and stop - no closing question or offer ("would you like to proceed", "let me know if...", a Discovery Call invitation, etc.) unless the visitor already has high buying intent or asked to talk to the team.`,
} as const;
