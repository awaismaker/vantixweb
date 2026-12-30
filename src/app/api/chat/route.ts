import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { CHAT_CONFIG } from '@/server/chat/chat.config';
import { logger } from '@/server/logger';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const log = logger.child('api.chat');

const messageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().min(1).max(CHAT_CONFIG.MAX_MESSAGE_LENGTH),
});

const requestSchema = z.object({
  messages: z.array(messageSchema).min(1),
});

type GroqStreamChunk = {
  choices?: Array<{
    delta?: {
      content?: string;
    };
  }>;
};

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 422 });
  }

  const history = parsed.data.messages.slice(-CHAT_CONFIG.HISTORY_LIMIT);

  const controller = new AbortController();
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, CHAT_CONFIG.REQUEST_TIMEOUT_MS);
  request.signal.addEventListener('abort', () => controller.abort());

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    log.error('GROQ_API_KEY is missing from environment variables');
    return NextResponse.json(
      { error: 'Chat API configuration missing.' },
      { status: 500 }
    );
  }

  let upstream: Response;
  try {
    upstream = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
  model: 'openai/gpt-oss-120b',
  messages: [
    { role: 'system', content: CHAT_CONFIG.SYSTEM_PROMPT },
    ...history,
  ],
  stream: true,
}),
      signal: controller.signal,
    });
  } catch (error) {
    clearTimeout(timeout);
    log.error('failed to reach Groq API', {
      detail: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Sorry, I'm having trouble connecting right now." },
      { status: 503 }
    );
  }

  if (!upstream.ok || !upstream.body) {
    clearTimeout(timeout);
    const detail = await upstream.text().catch(() => '');
    log.error('Groq API error', { status: upstream.status, detail });
    return NextResponse.json(
      { error: "Sorry, I'm having trouble connecting right now." },
      { status: 502 }
    );
  }

  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = '';

  const stream = new ReadableStream<Uint8Array>({
    async start(streamController) {
      const reader = upstream.body!.getReader();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || trimmed === 'data: [DONE]') continue;
            if (trimmed.startsWith('data: ')) {
              const jsonStr = trimmed.slice(6);
              try {
                const parsedLine = JSON.parse(jsonStr) as GroqStreamChunk;
                const token = parsedLine.choices?.[0]?.delta?.content;
                if (token) streamController.enqueue(encoder.encode(token));
              } catch (error) {
                log.error('failed parsing Groq chunk', {
                  detail: error instanceof Error ? error.message : String(error),
                });
              }
            }
          }
        }
      } catch (error) {
        log.error('Groq stream read failed', {
          detail: error instanceof Error ? error.message : String(error),
        });
        if (timedOut) {
          streamController.enqueue(
            encoder.encode(
              '\n\nRequest timed out. Please try asking again.'
            )
          );
        }
      } finally {
        clearTimeout(timeout);
        streamController.close();
      }
    },
    cancel() {
      controller.abort();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}