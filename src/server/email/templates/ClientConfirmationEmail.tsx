import { site } from '@/lib/site';
import { EmailLayout, EmailHeading, EmailBody, EmailFooterNote } from './EmailLayout';

export type ClientConfirmationEmailProps = {
  name: string;
  kind: 'PROJECT_ENQUIRY' | 'DISCOVERY_CALL' | 'START_PROJECT_ORDER';
  preferredDate?: string;
  preferredWindow?: string;
};

/**
 * Sent to the visitor immediately after either public form is submitted.
 *
 * Copy deliberately echoes the existing on-screen success states
 * (ContactForm's "we reply within one business day", BookingForm's "we will
 * confirm a time by email") so the email is not the first place the visitor
 * hears a different promise than the page just made them.
 */
export function ClientConfirmationEmail({ name, kind, preferredDate, preferredWindow }: ClientConfirmationEmailProps) {
  const firstName = name.trim().split(' ')[0] || name;

  if (kind === 'DISCOVERY_CALL') {
    return (
      <EmailLayout previewText={`We received your discovery call request, ${firstName}`}>
        <EmailHeading>Request received</EmailHeading>
        <EmailBody>
          Thanks, {firstName}. We received your request for a discovery call
          {preferredDate ? ` on ${preferredDate}` : ''}
          {preferredWindow ? ` (${preferredWindow})` : ''}. We will confirm a time by email within one
          business day, along with a short agenda so the call is useful rather than exploratory.
        </EmailBody>
        <EmailFooterNote>
          If anything above is wrong or your plans change, just reply to this email — a person reads
          every reply.
        </EmailFooterNote>
      </EmailLayout>
    );
  }

  return (
    <EmailLayout previewText={`Thanks for reaching out, ${firstName}`}>
      <EmailHeading>Thank you — that came through</EmailHeading>
      <EmailBody>
        Thanks, {firstName}. We read every enquiry ourselves and reply within one business day,
        usually sooner. If it is urgent, reply to this email and put &ldquo;urgent&rdquo; in the
        subject line.
      </EmailBody>
      <EmailFooterNote>
        You are receiving this because you submitted a project enquiry at {site.url.replace('https://', '')}.
      </EmailFooterNote>
    </EmailLayout>
  );
}

export default ClientConfirmationEmail;
