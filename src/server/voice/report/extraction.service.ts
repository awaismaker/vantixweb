import 'server-only';
import { z } from 'zod';
import { env } from '@/server/env';
import { logger } from '@/server/logger';
import { ConfigurationError } from '@/server/errors';
import { getTranscript } from '../transcript/transcript.service';
import { getReport, updateReport } from './report.service';
import { computeLeadScore } from './lead-score';
import type { VoiceReportRecord } from '../types/report';

/**
 * Turns a finished call's transcript into the structured VoiceReport - the
 * one AI pass the rest of Sprint 5.1/5.2's infrastructure was built to lead
 * up to (see pipeline.ts's doc comment). Runs once, after the call ends,
 * not turn-by-turn: extraction needs the whole conversation in view to
 * avoid contradicting an earlier answer, and running it live would compete
 * with the realtime call for the same OpenAI quota for no benefit the
 * visitor would ever see.
 *
 * Plain `fetch` against the Chat Completions endpoint, same reasoning as
 * realtime-session.service.ts: this is one HTTP request, not enough surface
 * to justify the `openai` package.
 */

const log = logger.child('voice.extraction');

const CHAT_COMPLETIONS_ENDPOINT = 'https://api.openai.com/v1/chat/completions';

const EXTRACTION_SYSTEM_PROMPT = `You turn a voice-call transcript between a Vantage Studio sales rep and a website visitor into a structured lead report for the internal team.

Rules:
- Only use what was actually said. Never invent, assume, or guess a value that was not stated or clearly implied.
- If something was not discussed, its field must be null (or an empty array for list fields) - do not leave it out, and do not fill it with a placeholder like "not mentioned" or "unknown".
- Keep list fields (requiredPages, features, integrations, painPoints, goals) short, plain phrases pulled from what was said - not full sentences.
- "summary" is 2-4 sentences, third person, written for someone who was not on the call: what the visitor wants and any context that matters.
- "nextAction" is one concise, concrete recommendation for what the Vantage team should do next (e.g. "Send a proposal covering appointment booking and a redesign, budget ~$2,000, target 4-week timeline."). Never claim contact with the visitor already happened beyond this call.
- "notes" is for anything worth flagging that does not fit another field - leave null if there is nothing.`;

const REPORT_JSON_SCHEMA = {
  name: 'voice_report_extraction',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    properties: {
      name: { type: ['string', 'null'] },
      email: { type: ['string', 'null'] },
      phone: { type: ['string', 'null'] },
      company: { type: ['string', 'null'] },
      budget: { type: ['string', 'null'] },
      timeline: { type: ['string', 'null'] },
      country: { type: ['string', 'null'] },
      state: { type: ['string', 'null'] },
      city: { type: ['string', 'null'] },
      business: { type: ['string', 'null'] },
      projectType: { type: ['string', 'null'] },
      currentWebsite: { type: ['string', 'null'] },
      requiredPages: { type: ['array', 'null'], items: { type: 'string' } },
      features: { type: ['array', 'null'], items: { type: 'string' } },
      integrations: { type: ['array', 'null'], items: { type: 'string' } },
      branding: { type: ['string', 'null'] },
      deadline: { type: ['string', 'null'] },
      urgency: { type: ['string', 'null'] },
      painPoints: { type: ['array', 'null'], items: { type: 'string' } },
      goals: { type: ['array', 'null'], items: { type: 'string' } },
      traffic: { type: ['string', 'null'] },
      marketing: { type: ['string', 'null'] },
      seo: { type: ['string', 'null'] },
      hosting: { type: ['string', 'null'] },
      maintenance: { type: ['string', 'null'] },
      notes: { type: ['string', 'null'] },
      summary: { type: ['string', 'null'] },
      nextAction: { type: ['string', 'null'] },
    },
    required: [
      'name', 'email', 'phone', 'company', 'budget', 'timeline', 'country', 'state', 'city',
      'business', 'projectType', 'currentWebsite', 'requiredPages', 'features', 'integrations',
      'branding', 'deadline', 'urgency', 'painPoints', 'goals', 'traffic', 'marketing', 'seo',
      'hosting', 'maintenance', 'notes', 'summary', 'nextAction',
    ],
  },
} as const;

const extractionResultSchema = z.object({
  name: z.string().nullable(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  company: z.string().nullable(),
  budget: z.string().nullable(),
  timeline: z.string().nullable(),
  country: z.string().nullable(),
  state: z.string().nullable(),
  city: z.string().nullable(),
  business: z.string().nullable(),
  projectType: z.string().nullable(),
  currentWebsite: z.string().nullable(),
  requiredPages: z.array(z.string()).nullable(),
  features: z.array(z.string()).nullable(),
  integrations: z.array(z.string()).nullable(),
  branding: z.string().nullable(),
  deadline: z.string().nullable(),
  urgency: z.string().nullable(),
  painPoints: z.array(z.string()).nullable(),
  goals: z.array(z.string()).nullable(),
  traffic: z.string().nullable(),
  marketing: z.string().nullable(),
  seo: z.string().nullable(),
  hosting: z.string().nullable(),
  maintenance: z.string().nullable(),
  notes: z.string().nullable(),
  summary: z.string().nullable(),
  nextAction: z.string().nullable(),
});

type ExtractionResult = z.infer<typeof extractionResultSchema>;

function transcriptToPlainText(lines: { speaker: string; text: string }[]): string {
  return lines.map((line) => `${line.speaker === 'VISITOR' ? 'Visitor' : 'Vantage rep'}: ${line.text}`).join('\n');
}

async function callExtractionModel(transcriptText: string): Promise<ExtractionResult> {
  if (!env.OPENAI_API_KEY) {
    throw new ConfigurationError('Voice report extraction is not configured - OPENAI_API_KEY is not set.');
  }

  let response: Response;
  try {
    response = await fetch(CHAT_COMPLETIONS_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: env.OPENAI_EXTRACTION_MODEL,
        temperature: 0,
        messages: [
          { role: 'system', content: EXTRACTION_SYSTEM_PROMPT },
          { role: 'user', content: `Transcript:\n\n${transcriptText}` },
        ],
        response_format: { type: 'json_schema', json_schema: REPORT_JSON_SCHEMA },
      }),
    });
  } catch (error) {
    log.error('failed to reach OpenAI for report extraction', {
      detail: error instanceof Error ? error.message : String(error),
    });
    throw new ConfigurationError('Could not reach the report extraction provider.');
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => response.statusText);
    log.error('OpenAI rejected the report extraction request', { status: response.status, detail });
    throw new ConfigurationError('The report extraction provider rejected the request.');
  }

  const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new ConfigurationError('The report extraction provider returned no content.');

  const parsed = extractionResultSchema.safeParse(JSON.parse(content));
  if (!parsed.success) {
    log.error('report extraction response failed validation', { detail: parsed.error.message });
    throw new ConfigurationError('The report extraction provider returned an unexpected shape.');
  }

  return parsed.data;
}

/**
 * Extracts and persists the report for one session. Idempotent - safe to
 * call again (e.g. a retry after a transient failure); it always
 * overwrites with a fresh extraction rather than merging, since a full
 * re-read of the same transcript should always win over a partial previous
 * attempt.
 *
 * A transcript with no lines (the visitor opened the widget and left)
 * skips the AI call entirely - there is nothing to extract, and spending a
 * request on an empty transcript would only ever produce all-null fields.
 */
export async function generateVoiceReport(sessionId: string): Promise<VoiceReportRecord> {
  const transcript = await getTranscript(sessionId);

  if (transcript.length === 0) {
    const { score, quality, priority } = computeLeadScore({});
    return updateReport(sessionId, {
      summary: 'The visitor opened the call but the conversation did not produce any transcript.',
      leadScore: score,
      leadQuality: quality,
      priority,
    });
  }

  const transcriptText = transcriptToPlainText(transcript);

  let extracted: ExtractionResult;
  try {
    extracted = await callExtractionModel(transcriptText);
  } catch (error) {
    log.error('report extraction failed, leaving report as-is', {
      sessionId,
      detail: error instanceof Error ? error.message : String(error),
    });
    // Best-effort, same trade every other write in this pipeline makes: a
    // failed extraction must never surface as a failed call for the
    // visitor. The report simply stays whatever it was (empty, on a first
    // attempt) until a retry succeeds.
    return getReport(sessionId);
  }

  const { nextAction, ...reportFields } = extracted;
  const { score, quality, priority } = computeLeadScore(reportFields);

  return updateReport(sessionId, {
    ...reportFields,
    nextAction,
    leadScore: score,
    leadQuality: quality,
    priority,
  });
}
