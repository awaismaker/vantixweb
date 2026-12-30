import { Body, Container, Head, Html, Preview, Section, Text, Hr } from '@react-email/components';
import { site } from '@/lib/site';

/**
 * Shared React Email shell for every Sprint 3 transactional message.
 *
 * The existing magic-link email (Sprint 2, src/server/email/templates.ts) is
 * hand-written HTML and is left exactly as it is — it is not broken, and
 * rewriting it was not asked for. Everything new uses React Email instead,
 * per this sprint's instructions, sharing this one layout so the two
 * generations of templates still read as the same product: same palette,
 * same wordmark treatment, same footer.
 */

const INK = '#0b0f19';
const CARD = '#131a29';
const ACCENT = '#fe7743';
const BONE = '#ffffff';
const MUTED = '#9aa4b8';
const LINE = 'rgba(255,255,255,0.10)';

const FONT =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";

export function EmailLayout({
  previewText,
  children,
}: {
  previewText: string;
  children: React.ReactNode;
}) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{previewText}</Preview>
      <Body style={{ margin: 0, padding: 0, backgroundColor: INK, fontFamily: FONT }}>
        <Section style={{ padding: '40px 16px' }}>
          <Container
            style={{
              maxWidth: 560,
              backgroundColor: CARD,
              border: `1px solid ${LINE}`,
              borderRadius: 20,
              overflow: 'hidden',
            }}
          >
            <Section style={{ padding: '32px 32px 0 32px' }}>
              <table role="presentation" cellPadding={0} cellSpacing={0}>
                <tr>
                  <td>
                    <span
                      style={{
                        display: 'inline-block',
                        width: 28,
                        height: 28,
                        background: ACCENT,
                        borderRadius: 8,
                        verticalAlign: 'middle',
                      }}
                    />
                  </td>
                  <td style={{ paddingLeft: 10 }}>
                    <Text
                      style={{
                        margin: 0,
                        fontSize: 17,
                        fontWeight: 600,
                        color: BONE,
                        letterSpacing: '-0.02em',
                      }}
                    >
                      {site.wordmark}
                    </Text>
                  </td>
                </tr>
              </table>
            </Section>

            {children}
          </Container>

          <Text style={{ fontSize: 12, color: '#6b7688', marginTop: 24, textAlign: 'center' }}>
            {site.legalName}
          </Text>
        </Section>
      </Body>
    </Html>
  );
}

export const emailTokens = { INK, CARD, ACCENT, BONE, MUTED, LINE, FONT };

export function EmailHeading({ children }: { children: React.ReactNode }) {
  return (
    <Text
      style={{
        margin: '0 0 12px 0',
        fontSize: 22,
        lineHeight: 1.25,
        fontWeight: 600,
        letterSpacing: '-0.03em',
        color: BONE,
        padding: '28px 32px 0 32px',
      }}
    >
      {children}
    </Text>
  );
}

export function EmailBody({ children }: { children: React.ReactNode }) {
  return (
    <Text style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: MUTED, padding: '0 32px' }}>
      {children}
    </Text>
  );
}

export function EmailButton({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Section style={{ padding: '24px 32px' }}>
      <a
        href={href}
        style={{
          display: 'inline-block',
          background: ACCENT,
          color: INK,
          fontSize: 15,
          fontWeight: 600,
          textDecoration: 'none',
          padding: '14px 28px',
          borderRadius: 999,
        }}
      >
        {children}
      </a>
    </Section>
  );
}

/** Label/value row for a details table (budget, company, source, ...). */
export function EmailField({ label, value }: { label: string; value: string }) {
  return (
    <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ marginTop: 6 }}>
      <tr>
        <td style={{ fontSize: 12, color: '#6b7688', textTransform: 'uppercase', letterSpacing: '0.08em', paddingRight: 12, whiteSpace: 'nowrap', verticalAlign: 'top' }}>
          {label}
        </td>
        <td style={{ fontSize: 14, color: BONE, wordBreak: 'break-word' }}>{value}</td>
      </tr>
    </table>
  );
}

export function EmailDivider() {
  return <Hr style={{ borderColor: LINE, margin: '20px 32px' }} />;
}

export function EmailFooterNote({ children }: { children: React.ReactNode }) {
  return (
    <Text style={{ padding: '0 32px 28px 32px', fontSize: 12, lineHeight: 1.6, color: '#6b7688', margin: 0 }}>
      {children}
    </Text>
  );
}
