import { EmailLayout, EmailHeading, EmailBody, EmailButton, EmailFooterNote } from './EmailLayout';

export type LeadStatusEmailProps = {
  recipientName: string;
  leadName: string;
  leadEmail: string;
  adminUrl: string;
};

/**
 * Internal "lead won" notification, sent to the assigned team member only.
 * Covers the "Lead Won" template the sprint lists; LeadLostEmail below is its
 * mirror image and the two share this shape rather than being copy-pasted.
 */
export function LeadWonEmail({ recipientName, leadName, leadEmail, adminUrl }: LeadStatusEmailProps) {
  const firstName = recipientName.trim().split(' ')[0] || recipientName;
  return (
    <EmailLayout previewText={`${leadName} — marked as won`}>
      <EmailHeading>🎉 {leadName} is a win</EmailHeading>
      <EmailBody>
        {firstName}, {leadName} ({leadEmail}) has been marked WON.
      </EmailBody>
      <EmailButton href={adminUrl}>Open this lead</EmailButton>
      <EmailFooterNote>Internal notification — this was not sent to the client.</EmailFooterNote>
    </EmailLayout>
  );
}

/** Covers the "Lead Lost" template the sprint lists. */
export function LeadLostEmail({ recipientName, leadName, leadEmail, adminUrl }: LeadStatusEmailProps) {
  const firstName = recipientName.trim().split(' ')[0] || recipientName;
  return (
    <EmailLayout previewText={`${leadName} — marked as lost`}>
      <EmailHeading>{leadName} was marked as lost</EmailHeading>
      <EmailBody>
        {firstName}, {leadName} ({leadEmail}) has been marked LOST. Worth a quick note on why, while
        it is fresh.
      </EmailBody>
      <EmailButton href={adminUrl}>Open this lead</EmailButton>
      <EmailFooterNote>Internal notification — this was not sent to the client.</EmailFooterNote>
    </EmailLayout>
  );
}
