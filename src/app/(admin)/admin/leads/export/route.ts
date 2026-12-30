import { NextResponse, type NextRequest } from 'next/server';
import { requirePermission } from '@/server/auth/rbac';
import { exportLeads } from '@/server/services/lead-export.service';
import type { LeadKind, LeadStatus } from '@/generated/prisma/enums';
import { logger } from '@/server/logger';

/**
 * Export as a Route Handler, not a Server Action.
 *
 * A file download needs real HTTP response headers (`Content-Type`,
 * `Content-Disposition`) that trigger the browser's native save behaviour — a
 * Server Action returns serialised React data, not a raw response, so it
 * cannot do this. A plain `<a href="/admin/leads/export?...">` needs no
 * client JavaScript at all to work, which a Server Action call would.
 *
 * `requirePermission` is what actually gates this: the App Router does not
 * apply the (admin) layout's checks to routes under it automatically, so this
 * handler re-asserts the requirement rather than assuming the layout already
 * ran for this specific request.
 */

const log = logger.child('leads-export-route');

function parseList(value: string | null): string[] | undefined {
  return value ? value.split(',').map((v) => v.trim()).filter(Boolean) : undefined;
}

export async function GET(request: NextRequest) {
  const session = await requirePermission('leads:export', '/admin/leads');

  const params = request.nextUrl.searchParams;
  const format = params.get('format') === 'json' ? 'json' : 'csv';
  const ids = parseList(params.get('ids'));

  try {
    const result = await exportLeads(
      format,
      ids?.length
        ? { ids }
        : {
            filters: {
              query: params.get('q') ?? undefined,
              status: parseList(params.get('status')) as LeadStatus[] | undefined,
              kind: parseList(params.get('kind')) as LeadKind[] | undefined,
              budget: parseList(params.get('budget')),
              source: parseList(params.get('source')),
              spamOnly: params.get('spam') === '1',
              includeArchived: params.get('includeArchived') === '1',
            },
          },
      { id: session.user.id, email: session.user.email ?? '', name: session.user.name },
    );

    const filename = `leads-export-${new Date().toISOString().slice(0, 10)}.${format}`;

    return new NextResponse(result.content, {
      status: 200,
      headers: {
        'Content-Type': `${result.contentType}; charset=utf-8`,
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    log.error('export failed', { detail: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Could not generate the export. Please try again.' }, { status: 500 });
  }
}
