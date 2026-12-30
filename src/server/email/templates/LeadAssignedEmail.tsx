import { EmailLayout, EmailHeading, EmailBody, EmailButton, EmailFooterNote } from './EmailLayout';

export type LeadAssignedEmailProps = {
  assigneeName: string;
  leadName: string;
  leadEmail: string;
  assignedByName: string;
  adminUrl: string;
};

/** Internal notification sent when a lead is assigned to a team member. */
export function LeadAssignedEmail({ assigneeName, leadName, leadEmail, assignedByName, adminUrl }: LeadAssignedEmailProps) {
  const firstName = assigneeName.trim().split(' ')[0] || assigneeName;

  return (
    <EmailLayout previewText={`${leadName} was assigned to you`}>
      <EmailHeading>A lead was assigned to you</EmailHeading>
      <EmailBody>
        {firstName}, {assignedByName} assigned {leadName} ({leadEmail}) to you.
      </EmailBody>
      <EmailButton href={adminUrl}>Open this lead</EmailButton>
      <EmailFooterNote>Internal notification — this was not sent to the lead.</EmailFooterNote>
    </EmailLayout>
  );
}

export default LeadAssignedEmail;
