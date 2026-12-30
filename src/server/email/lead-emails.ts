import 'server-only';
import { render } from '@react-email/render';
import { sendEmail, type SendEmailResult } from './client';
import { AdminNewLeadEmail, type AdminNewLeadEmailProps } from './templates/AdminNewLeadEmail';
import { AdminBookingEmail, type AdminBookingEmailProps } from './templates/AdminBookingEmail';
import { ClientConfirmationEmail, type ClientConfirmationEmailProps } from './templates/ClientConfirmationEmail';
import { LeadAssignedEmail, type LeadAssignedEmailProps } from './templates/LeadAssignedEmail';
import { LeadWonEmail, LeadLostEmail, type LeadStatusEmailProps } from './templates/LeadStatusEmail';
import { site } from '@/lib/site';

/**
 * Renders a React Email component to {html, text} and sends it through the
 * existing transport (src/server/email/client.ts — Resend over fetch, or the
 * dev-mode log fallback when RESEND_API_KEY is unset). This is the only place
 * @react-email/render is called, so every new template funnels through the
 * same rendering path rather than each call site remembering to render both
 * parts.
 */
async function deliver(to: string, subject: string, element: React.ReactElement): Promise<SendEmailResult> {
  const [html, text] = await Promise.all([
    render(element),
    render(element, { plainText: true }),
  ]);
  return sendEmail({ to, subject, html, text });
}

export function sendAdminNewLeadEmail(to: string, props: AdminNewLeadEmailProps) {
  return deliver(to, `New enquiry: ${props.name}`, AdminNewLeadEmail(props));
}

export function sendAdminBookingEmail(to: string, props: AdminBookingEmailProps) {
  return deliver(to, `Discovery call requested: ${props.name}`, AdminBookingEmail(props));
}

export function sendClientConfirmationEmail(to: string, props: ClientConfirmationEmailProps) {
  const subject =
    props.kind === 'DISCOVERY_CALL' ? `Your discovery call request — ${site.name}` : `Thanks for reaching out — ${site.name}`;
  return deliver(to, subject, ClientConfirmationEmail(props));
}

export function sendLeadAssignedEmail(to: string, props: LeadAssignedEmailProps) {
  return deliver(to, `Assigned to you: ${props.leadName}`, LeadAssignedEmail(props));
}

export function sendLeadWonEmail(to: string, props: LeadStatusEmailProps) {
  return deliver(to, `Won: ${props.leadName}`, LeadWonEmail(props));
}

export function sendLeadLostEmail(to: string, props: LeadStatusEmailProps) {
  return deliver(to, `Lost: ${props.leadName}`, LeadLostEmail(props));
}
