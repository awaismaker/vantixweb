import { Section, Text } from '@react-email/components';
import { site } from '@/lib/site';
import { EmailLayout, EmailHeading, EmailBody, EmailButton, EmailField, EmailDivider, EmailFooterNote, emailTokens } from './EmailLayout';

export type AdminNewLeadEmailProps = {
  leadId: string;
  name: string;
  email: string;
  company?: string | null;
  website?: string | null;
  budget?: string | null;
  services: string[];
  /** Set only for chat-driven submissions — the static contact form has no equivalents for these. */
  projectType?: string | null;
  timeline?: string | null;
  packageName?: string | null;
  message: string;
  spamScore: number;
  adminUrl: string;
};

/** Sent to the agency the moment a Start Your Project / Contact form / chat submission is saved. */
export function AdminNewLeadEmail({
  name,
  email,
  company,
  website,
  budget,
  services,
  projectType,
  timeline,
  packageName,
  message,
  spamScore,
  adminUrl,
}: AdminNewLeadEmailProps) {
  return (
    <EmailLayout previewText={`New project enquiry from ${name}`}>
      <EmailHeading>New project enquiry</EmailHeading>
      <EmailBody>
        {name} just submitted the contact form{company ? ` on behalf of ${company}` : ''}.
        {spamScore > 0 && spamScore < 70 && ' Flagged with a non-zero spam score — worth a quick sanity check.'}
      </EmailBody>

      <Section style={{ padding: '20px 32px 0 32px' }}>
        <EmailField label="Name" value={name} />
        <EmailField label="Email" value={email} />
        {company && <EmailField label="Company" value={company} />}
        {website && <EmailField label="Website" value={website} />}
        {projectType && <EmailField label="Project type" value={projectType} />}
        {packageName && <EmailField label="Package" value={packageName} />}
        {budget && <EmailField label="Budget" value={budget} />}
        {timeline && <EmailField label="Timeline" value={timeline} />}
        {services.length > 0 && <EmailField label="Services" value={services.join(', ')} />}
        {spamScore > 0 && <EmailField label="Spam score" value={String(spamScore)} />}
      </Section>

      <EmailDivider />

      <Section style={{ padding: '0 32px' }}>
        <Text style={{ fontSize: 12, color: emailTokens.MUTED, textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 6px 0' }}>
          Message
        </Text>
        <Text style={{ fontSize: 14, lineHeight: 1.6, color: emailTokens.BONE, whiteSpace: 'pre-wrap', margin: 0 }}>
          {message}
        </Text>
      </Section>

      <EmailButton href={adminUrl}>View in admin</EmailButton>
      <EmailFooterNote>
        Sent automatically by {site.name} when a lead is created. Reply directly to this email to
        reach {name} at {email}.
      </EmailFooterNote>
    </EmailLayout>
  );
}

export default AdminNewLeadEmail;
