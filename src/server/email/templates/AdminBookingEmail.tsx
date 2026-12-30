import { Section, Text } from '@react-email/components';
import { site } from '@/lib/site';
import { EmailLayout, EmailHeading, EmailBody, EmailButton, EmailField, EmailDivider, EmailFooterNote, emailTokens } from './EmailLayout';

export type AdminBookingEmailProps = {
  name: string;
  email: string;
  company?: string | null;
  phone?: string | null;
  projectType?: string | null;
  preferredDate: string;
  preferredWindow: string;
  timezone: string;
  message?: string | null;
  spamScore: number;
  adminUrl: string;
};

/** Sent to the agency the moment a Book Discovery Call submission is saved. */
export function AdminBookingEmail({
  name,
  email,
  company,
  phone,
  projectType,
  preferredDate,
  preferredWindow,
  timezone,
  message,
  spamScore,
  adminUrl,
}: AdminBookingEmailProps) {
  return (
    <EmailLayout previewText={`Discovery call requested by ${name}`}>
      <EmailHeading>New discovery call requested</EmailHeading>
      <EmailBody>
        {name} asked to book a discovery call for {preferredDate} ({preferredWindow}, {timezone}).
      </EmailBody>

      <Section style={{ padding: '20px 32px 0 32px' }}>
        <EmailField label="Name" value={name} />
        <EmailField label="Email" value={email} />
        {phone && <EmailField label="Phone" value={phone} />}
        {company && <EmailField label="Company" value={company} />}
        {projectType && <EmailField label="Project type" value={projectType} />}
        <EmailField label="Preferred date" value={preferredDate} />
        <EmailField label="Preferred window" value={preferredWindow} />
        <EmailField label="Time zone" value={timezone} />
        {spamScore > 0 && <EmailField label="Spam score" value={String(spamScore)} />}
      </Section>

      {message && (
        <>
          <EmailDivider />
          <Section style={{ padding: '0 32px' }}>
            <Text style={{ fontSize: 12, color: emailTokens.MUTED, textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 6px 0' }}>
              Notes from the visitor
            </Text>
            <Text style={{ fontSize: 14, lineHeight: 1.6, color: emailTokens.BONE, whiteSpace: 'pre-wrap', margin: 0 }}>
              {message}
            </Text>
          </Section>
        </>
      )}

      <EmailButton href={adminUrl}>Confirm this booking</EmailButton>
      <EmailFooterNote>
        Sent automatically by {site.name}. This time is requested, not yet confirmed — reply to{' '}
        {email} to lock it in.
      </EmailFooterNote>
    </EmailLayout>
  );
}

export default AdminBookingEmail;
