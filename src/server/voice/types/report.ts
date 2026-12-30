import type { VoiceLeadQuality } from '@/generated/prisma/enums';

export type { VoiceLeadQuality };

/**
 * The structured report a future AI pass extracts from a transcript.
 *
 * Field list matches the sprint brief exactly - nothing added, nothing
 * hardcoded, nothing pre-filled. Every field is optional because Sprint 5.1
 * creates one empty report per session (see report.service.ts) with every
 * field null; Sprint 5.2 fills in whatever the conversation actually
 * covered, never more.
 */
export interface VoiceReportData {
  name: string | null;
  email: string | null;
  phone: string | null;
  company: string | null;

  budget: string | null;
  timeline: string | null;

  country: string | null;
  state: string | null;
  city: string | null;

  business: string | null;
  projectType: string | null;
  currentWebsite: string | null;

  requiredPages: string[] | null;
  features: string[] | null;
  integrations: string[] | null;

  branding: string | null;
  deadline: string | null;
  urgency: string | null;

  painPoints: string[] | null;
  goals: string[] | null;

  traffic: string | null;
  marketing: string | null;
  seo: string | null;
  hosting: string | null;
  maintenance: string | null;

  notes: string | null;
  summary: string | null;

  /** Computed once by extraction.service.ts right after the call ends - see the field's doc comment in schema.prisma. */
  leadScore: number | null;
  leadQuality: VoiceLeadQuality | null;
  priority: string | null;
  nextAction: string | null;
}

/** `VoiceReportData` plus the identifiers that place it - what the /api/voice/report route and the (future) admin viewer actually work with. */
export interface VoiceReportRecord extends VoiceReportData {
  id: string;
  sessionId: string;
  createdAt: string;
  updatedAt: string;
}

/** Every field, null. The single place that defines what "empty" means, so report.service.ts and any future caller agree on it. */
export const EMPTY_VOICE_REPORT: VoiceReportData = {
  name: null,
  email: null,
  phone: null,
  company: null,
  budget: null,
  timeline: null,
  country: null,
  state: null,
  city: null,
  business: null,
  projectType: null,
  currentWebsite: null,
  requiredPages: null,
  features: null,
  integrations: null,
  branding: null,
  deadline: null,
  urgency: null,
  painPoints: null,
  goals: null,
  traffic: null,
  marketing: null,
  seo: null,
  hosting: null,
  maintenance: null,
  notes: null,
  summary: null,
  leadScore: null,
  leadQuality: null,
  priority: null,
  nextAction: null,
};

/** A partial update - what report.service.ts's `updateReport` and the PATCH route accept. */
export type VoiceReportPatch = Partial<VoiceReportData>;
