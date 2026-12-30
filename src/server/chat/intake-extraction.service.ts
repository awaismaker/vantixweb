import 'server-only';
import { z } from 'zod';
import { env } from '@/server/env';
import { logger } from '@/server/logger';

export type ChatTurn = { role: 'user' | 'assistant'; content: string };

/**
 * Turns the visitor/assistant chat transcript into structured project-intake
 * fields, so the "Start a project" conversation in ChatOverlay can be backed
 * by a real Lead instead of vanishing when the overlay closes.
 *
 * Same shape of idea as src/server/voice/report/extraction.service.ts (one AI
 * pass, all fields nullable, never invent a value that was not said) but
 * against the local Ollama model this project already uses for the chat
 * itself (src/app/api/chat/route.ts) rather than OpenAI — this runs mid
 * conversation, every turn, so it needs to stay on infrastructure that is
 * already configured and free to call repeatedly.
 *
 * Deliberately non-streaming and low-token: this is a small structured
 * read-out, not a conversational reply, so `num_predict` is capped well below
 * a normal turn's budget to keep it fast on the same CPU-only model
 * chat.config.ts's own comments describe as slow.
 */

const log = logger.child('chat.intake-extraction');

/**
 * This call and the main chat turn (src/app/api/chat/route.ts) both hit the
 * same single local Ollama process, which serialises requests - so a hung
 * extraction call doesn't just fail on its own, it sits in Ollama's queue and
 * slows down (or times out) the actual conversational reply behind it too.
 * A hard cap, shorter than the main chat's 90s REQUEST_TIMEOUT_MS, makes a
 * stuck extraction fail fast instead of compounding into that.
 */
const EXTRACTION_TIMEOUT_MS = 45_000;

const EXTRACTION_SYSTEM_PROMPT = `You read a conversation between a website visitor and Vantage AI (a web design agency's chat assistant) and pull out project-intake details as JSON.

Rules:
- Only use what the VISITOR actually said, in their own messages. The ASSISTANT's messages are never a source of customer data - if the assistant suggested, guessed, or recommended a feature, price, timeline, or package the visitor never stated or agreed to, that is the assistant's idea, not the customer's requirement, and must NOT appear in any field.
- If something was not mentioned by the visitor, its field must be null — never a placeholder like "not mentioned" or "n/a", and never something invented to fill the gap.
- "requirements" is a short plain-English summary (1-3 sentences) of what the VISITOR said they want built, in their own terms — not a full transcript quote, not padded with pleasantries, and never including a feature only the assistant proposed unless the visitor's own words confirm they want it too.
- "budget" and "timeline" are copied close to verbatim from what the visitor said (e.g. "$1,500", "2-4 weeks") — do not convert to a different format or unit.
- "company" is the visitor's actual business/organisation NAME (e.g. "ABC Dental", "Acme Corp") - a proper noun someone could look up. It is NOT what kind of business it is: "a restaurant business", "a dental practice", "an e-commerce store" describe the business TYPE, which belongs in "projectType" instead, never in "company". If the visitor never gave an actual name, "company" must be null even if they described what their business does.
- "projectType" is a short phrase (e.g. "Dental website", "E-commerce redesign") — not a full sentence.
- "packageName" is only set to "Starter", "Business", or "Premium" if the assistant recommended that package based on requirements the visitor actually stated, or the visitor named it themselves — never invent a package that was never discussed in this conversation at all. Otherwise null.
- Output strict JSON matching the given shape exactly, no extra keys, no commentary.`;

const EXTRACTION_JSON_SHAPE = `{"name":string|null,"email":string|null,"company":string|null,"projectType":string|null,"requirements":string|null,"timeline":string|null,"budget":string|null,"packageName":string|null}`;

const extractionResultSchema = z.object({
  name: z.string().trim().min(1).max(200).nullable().catch(null),
  email: z.string().trim().max(320).nullable().catch(null),
  company: z.string().trim().max(200).nullable().catch(null),
  projectType: z.string().trim().max(200).nullable().catch(null),
  requirements: z.string().trim().max(5000).nullable().catch(null),
  timeline: z.string().trim().max(200).nullable().catch(null),
  budget: z.string().trim().max(100).nullable().catch(null),
  packageName: z.string().trim().max(100).nullable().catch(null),
});

export type ProjectIntakeExtraction = z.infer<typeof extractionResultSchema>;

const EMPTY_EXTRACTION: ProjectIntakeExtraction = {
  name: null,
  email: null,
  company: null,
  projectType: null,
  requirements: null,
  timeline: null,
  budget: null,
  packageName: null,
};

function transcriptToPlainText(turns: ChatTurn[]): string {
  return turns.map((turn) => `${turn.role === 'user' ? 'Visitor' : 'Assistant'}: ${turn.content}`).join('\n');
}

/**
 * The system prompt already tells the model to use null instead of a
 * placeholder - measured live against this 3B model, it still sometimes
 * writes "not mentioned" or "n/a" as if it were a real value. A prompt
 * instruction alone isn't a guarantee, so this is enforced in code too.
 */
const PLACEHOLDER_PATTERN =
  /^(not mentioned|not specified|not provided|not given|not stated|not applicable|no information( provided| given)?|none( provided| given| mentioned)?|unknown|n\/?a)$/i;

/**
 * Second, independent line of defence against exactly the failure mode that
 * makes an invented name, email or company name dangerous: the system prompt
 * already says never to invent one, but a 3B model has been observed doing
 * it anyway - guessing "firstinitiallastname@example.com" from a visitor's
 * name, turning "my restaurant business" plus the visitor's own name into a
 * fabricated "RIAZ RESTAURANT", or once even garbling "Awais riaz" plus a
 * later "yes" into "Awais riazyes" and overwriting an already-correct name
 * with it (mergeIntakeDraft in ChatOverlay.tsx always prefers the newest
 * non-null value, precisely so a real correction can replace an old value -
 * which means a corrupted one can too, unless it's caught here first). Name,
 * email, company, timeline and budget are uniquely checkable this way,
 * unlike free-form fields such as requirements or projectType which
 * legitimately get paraphrased/summarised - so all four are rejected
 * outright unless they actually appear (as a substring, case insensitive -
 * "Northwind Dental" still matches a visitor who wrote "Northwind Dental
 * Group") in the VISITOR's own messages. Timeline and budget specifically
 * are also observed being filled from the ASSISTANT's own package-timeline
 * estimates (e.g. quoting the Business package's standard "2-4 weeks" as if
 * the visitor had asked for that) rather than left null when the visitor
 * never gave one - the same verbatim check catches that too, since an
 * assistant-only estimate never appears in the visitor's own messages.
 */
function sanitizeExtraction(result: ProjectIntakeExtraction, turns: ChatTurn[]): ProjectIntakeExtraction {
  const clean = (value: string | null): string | null => (value && PLACEHOLDER_PATTERN.test(value.trim()) ? null : value);

  const visitorText = turns
    .filter((t) => t.role === 'user')
    .map((t) => t.content)
    .join(' \n')
    .toLowerCase();

  const verifyStated = (value: string | null, field: string): string | null => {
    const cleaned = clean(value);
    if (!cleaned) return null;
    if (visitorText.includes(cleaned.toLowerCase())) return cleaned;
    log.warn('extraction returned a value the visitor never actually wrote - discarding it', { field, value: cleaned });
    return null;
  };

  const name = verifyStated(result.name, 'name');
  let company = verifyStated(result.company, 'company');
  // Observed distinctly from the "invented" case above: the model has also
  // copied the visitor's own name into "company" when no real company was
  // ever mentioned - that text genuinely appears in the transcript, so the
  // verbatim check alone doesn't catch it. A company is never just the same
  // person's name repeated.
  if (company && name && company.trim().toLowerCase() === name.trim().toLowerCase()) {
    log.warn('extraction copied the visitor\'s name into "company" - discarding it', { value: company });
    company = null;
  }

  return {
    name,
    email: verifyStated(result.email, 'email'),
    company,
    projectType: clean(result.projectType),
    requirements: clean(result.requirements),
    timeline: verifyStated(result.timeline, 'timeline'),
    budget: verifyStated(result.budget, 'budget'),
    packageName: clean(result.packageName),
  };
}

/**
 * Extracts project-intake fields from the transcript so far. Best-effort:
 * any failure (unreachable Ollama, malformed JSON, a validation mismatch)
 * returns all-null rather than throwing — the caller merges this into a
 * running draft, so a failed extraction just means "no new information this
 * turn," never a broken conversation.
 */
export async function extractProjectIntake(turns: ChatTurn[]): Promise<ProjectIntakeExtraction> {
  const transcriptText = transcriptToPlainText(turns);
  if (!transcriptText.trim()) return EMPTY_EXTRACTION;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), EXTRACTION_TIMEOUT_MS);

  try {
    const response = await fetch(`${env.OLLAMA_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: env.OLLAMA_MODEL,
        stream: false,
        format: 'json',
        options: { temperature: 0, num_predict: 300 },
        messages: [
          { role: 'system', content: `${EXTRACTION_SYSTEM_PROMPT}\n\nJSON shape: ${EXTRACTION_JSON_SHAPE}` },
          { role: 'user', content: `Conversation so far:\n\n${transcriptText}` },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      log.warn('ollama rejected the extraction request', { status: response.status });
      return EMPTY_EXTRACTION;
    }

    const data = (await response.json()) as { message?: { content?: string } };
    const content = data.message?.content;
    if (!content) return EMPTY_EXTRACTION;

    let raw: unknown;
    try {
      raw = JSON.parse(content);
    } catch {
      log.warn('extraction model returned non-JSON content');
      return EMPTY_EXTRACTION;
    }

    const parsed = extractionResultSchema.safeParse(raw);
    if (!parsed.success) {
      log.warn('extraction response failed validation', { detail: parsed.error.message });
      return EMPTY_EXTRACTION;
    }

    return sanitizeExtraction(parsed.data, turns);
  } catch (error) {
    const aborted = error instanceof Error && error.name === 'AbortError';
    log.warn(aborted ? 'intake extraction timed out' : 'failed to reach ollama for intake extraction', {
      detail: aborted ? `exceeded ${EXTRACTION_TIMEOUT_MS}ms` : error instanceof Error ? error.message : String(error),
    });
    return EMPTY_EXTRACTION;
  } finally {
    clearTimeout(timeout);
  }
}
