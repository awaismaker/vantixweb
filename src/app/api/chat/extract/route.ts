import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { CHAT_CONFIG } from '@/server/chat/chat.config';
import { getRequestMeta } from '@/server/http/request-meta';
import { logger } from '@/server/logger';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const log = logger.child('api.chat.extract');

const MAX_TURNS = 60;

const turnSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().min(1).max(CHAT_CONFIG.MAX_MESSAGE_LENGTH),
});

const requestSchema = z.object({
  messages: z.array(turnSchema).min(1).max(MAX_TURNS),
});

export async function POST(request: NextRequest) {
  const meta = await getRequestMeta();
  if (!meta.originIsTrusted) {
    return NextResponse.json({ error: 'Request origin could not be verified.' }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 422 });
  }

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'openai/gpt-oss-20b',
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'Extract client details from conversation as JSON with keys: name, email, company, projectType, requirements, timeline, budget, packageName. Return null for missing fields.',
          },
          ...parsed.data.messages,
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`Groq returned ${response.status}`);
    }

    const data = await response.json();
    const extracted = JSON.parse(data.choices[0].message.content);
    return NextResponse.json(extracted);
  } catch (error) {
    log.error('intake extraction failed unexpectedly', {
      detail: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({
      name: null, email: null, company: null, projectType: null,
      requirements: null, timeline: null, budget: null, packageName: null,
    });
  }
}