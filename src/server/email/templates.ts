import 'server-only';
import { site } from '@/lib/site';

/**
 * Email templates.
 *
 * Written as plain strings rather than with React Email, for two reasons:
 * these are the only two messages the application sends, and mail clients
 * require table layouts and inline styles that a component abstraction tends to
 * obscure rather than help. Every message ships both HTML and a text part -
 * text-only clients and spam filters both penalise HTML-only mail.
 *
 * Palette matches the site tokens so the email and the login page it leads to
 * look like the same product.
 */

const INK = '#0B0F19';
const CARD = '#131A29';
const ACCENT = '#FE7743';
const BONE = '#FFFFFF';
const MUTED = '#9AA4B8';
const LINE = 'rgba(255,255,255,0.10)';

function layout(inner: string) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="dark" />
  </head>
  <body style="margin:0;padding:0;background:${INK};">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${INK};padding:40px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:${CARD};border:1px solid ${LINE};border-radius:20px;overflow:hidden;">
            <tr>
              <td style="padding:32px 32px 0 32px;">
                <span style="display:inline-block;width:28px;height:28px;background:${ACCENT};border-radius:8px;"></span>
                <span style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:17px;font-weight:600;color:${BONE};letter-spacing:-0.02em;vertical-align:middle;margin-left:10px;">${site.wordmark}</span>
              </td>
            </tr>
            ${inner}
          </table>
          <p style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:12px;color:#6B7688;margin-top:24px;">
            ${site.legalName}
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function magicLinkEmail({ url, expiresInMinutes }: { url: string; expiresInMinutes: number }) {
  const html = layout(`
            <tr>
              <td style="padding:28px 32px 0 32px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
                <h1 style="margin:0 0 12px 0;font-size:24px;line-height:1.25;font-weight:600;letter-spacing:-0.03em;color:${BONE};">
                  Sign in to ${site.name}
                </h1>
                <p style="margin:0;font-size:15px;line-height:1.6;color:${MUTED};">
                  Click the button below to sign in. This link expires in ${expiresInMinutes} minutes and can only be used once.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 32px;">
                <a href="${url}" style="display:inline-block;background:${ACCENT};color:${INK};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:15px;font-weight:600;text-decoration:none;padding:14px 28px;border-radius:999px;">
                  Sign in
                </a>
              </td>
            </tr>
            <tr>
              <td style="padding:0 32px 28px 32px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
                <p style="margin:0 0 8px 0;font-size:12px;color:#6B7688;">Or paste this link into your browser:</p>
                <p style="margin:0;font-size:12px;color:${MUTED};word-break:break-all;">${url}</p>
                <p style="margin:20px 0 0 0;padding-top:20px;border-top:1px solid ${LINE};font-size:12px;line-height:1.6;color:#6B7688;">
                  If you did not request this, you can ignore this email - nobody can sign in without clicking the link.
                </p>
              </td>
            </tr>`);

  const text = [
    `Sign in to ${site.name}`,
    '',
    `Use this link to sign in. It expires in ${expiresInMinutes} minutes and can only be used once.`,
    '',
    url,
    '',
    'If you did not request this, you can ignore this email.',
  ].join('\n');

  return { subject: `Sign in to ${site.name}`, html, text };
}
