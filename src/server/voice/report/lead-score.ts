import type { VoiceLeadQuality } from '@/generated/prisma/enums';
import type { VoiceReportData } from '../types/report';

/**
 * The lead-qualification heuristic.
 *
 * Deliberately not asked of the AI: the same transcript must always produce
 * the same score, and a score the model invents per-call would drift every
 * time the wording of a response changes. This is a plain, auditable point
 * count over the fields extraction.service.ts already pulled out of the
 * transcript - nothing here is a scientifically validated measure of lead
 * quality, just an internal ordering signal for triage.
 */

function hasList(value: string[] | null | undefined): boolean {
  return Array.isArray(value) && value.length > 0;
}

function hasText(value: string | null | undefined): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

export interface LeadScoreResult {
  score: number;
  quality: VoiceLeadQuality;
  priority: string;
}

/** Only the fields the heuristic actually reads - callers with a partial extraction (or none at all) can pass exactly what they have. */
export type ScorableReportFields = Partial<
  Pick<
    VoiceReportData,
    | 'name'
    | 'email'
    | 'phone'
    | 'company'
    | 'business'
    | 'projectType'
    | 'requiredPages'
    | 'features'
    | 'integrations'
    | 'budget'
    | 'timeline'
    | 'deadline'
    | 'urgency'
  >
>;

/**
 * Points sum to 100 across six signals - reachability matters most (a great
 * project with no way to follow up is not yet a usable lead), budget and
 * timeline next (the two clearest signs someone is ready to move), then
 * identification, scope and urgency.
 */
export function computeLeadScore(report: ScorableReportFields): LeadScoreResult {
  let score = 0;

  if (hasText(report.name)) score += 10;
  if (hasText(report.email) || hasText(report.phone)) score += 15;

  if (hasText(report.company) || hasText(report.business)) score += 10;
  if (hasText(report.projectType)) score += 10;

  if (hasList(report.requiredPages) || hasList(report.features) || hasList(report.integrations)) score += 15;

  if (hasText(report.budget)) score += 20;
  if (hasText(report.timeline) || hasText(report.deadline)) score += 15;

  if (hasText(report.urgency)) score += 5;

  score = Math.max(0, Math.min(100, score));

  const quality: VoiceLeadQuality = score >= 81 ? 'VERY_HOT' : score >= 61 ? 'HOT' : score >= 31 ? 'WARM' : 'COLD';

  const priority: Record<VoiceLeadQuality, string> = {
    VERY_HOT: 'Urgent',
    HOT: 'High',
    WARM: 'Medium',
    COLD: 'Low',
  };

  return { score, quality, priority: priority[quality] };
}
