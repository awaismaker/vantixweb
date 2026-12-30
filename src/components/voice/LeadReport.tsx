'use client';

import {
  User,
  MapPin,
  DollarSign,
  Briefcase,
  LayoutDashboard,
  Target,
  TriangleAlert,
  FileText,
  Sparkles,
  StickyNote,
  Gauge,
  ArrowRight,
} from 'lucide-react';

export type LeadQuality = 'COLD' | 'WARM' | 'HOT' | 'VERY_HOT';

const QUALITY_LABEL: Record<LeadQuality, string> = {
  COLD: 'Cold',
  WARM: 'Warm',
  HOT: 'Hot',
  VERY_HOT: 'Very Hot',
};

const QUALITY_CLASSES: Record<LeadQuality, string> = {
  COLD: 'bg-slate-500/15 text-slate-300',
  WARM: 'bg-amber-500/15 text-amber-300',
  HOT: 'bg-orange-500/15 text-orange-300',
  VERY_HOT: 'bg-red-500/15 text-red-300',
};

export function LeadQualityBadge({ quality }: { quality: LeadQuality }) {
  return (
    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${QUALITY_CLASSES[quality]}`}>
      {QUALITY_LABEL[quality]}
    </span>
  );
}

export type VoiceReport = {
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

  requiredPages: unknown;
  features: unknown;
  integrations: unknown;

  branding: string | null;
  deadline: string | null;
  urgency: string | null;

  painPoints: unknown;
  goals: unknown;

  traffic: string | null;
  marketing: string | null;
  seo: string | null;
  hosting: string | null;
  maintenance: string | null;

  notes: string | null;
  summary: string | null;

  leadScore: number | null;
  leadQuality: LeadQuality | null;
  priority: string | null;
  nextAction: string | null;
};

interface LeadReportProps {
  report: VoiceReport | null;
}

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
      <div className="mb-5 flex items-center gap-3">
        <div className="rounded-xl bg-orange-500/15 p-2 text-orange-400">
          {icon}
        </div>

        <h3 className="text-lg font-semibold">{title}</h3>
      </div>

      {children}
    </div>
  );
}

function Field({
  label,
  value,
}: {
  label: string;
  value: string | null;
}) {
  return (
    <div className="space-y-1">
      <p className="text-xs uppercase tracking-wide text-muted">
        {label}
      </p>

      <p className="text-sm text-white">
        {value || '-'}
      </p>
    </div>
  );
}

function ListField({
  title,
  items,
}: {
  title: string;
  items: unknown;
}) {
  const values =
    Array.isArray(items)
      ? items
      : [];

  return (
    <div>
      <p className="mb-3 text-xs uppercase tracking-wide text-muted">
        {title}
      </p>

      {values.length === 0 ? (
        <p className="text-sm text-muted">
          None
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {values.map((item, index) => (
            <span
              key={index}
              className="rounded-full bg-orange-500/15 px-3 py-1 text-sm text-orange-300"
            >
              {String(item)}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function LeadReport({
  report,
}: LeadReportProps) {
  if (!report) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center">
        <FileText className="mx-auto mb-4 h-10 w-10 text-orange-400" />

        <h3 className="text-xl font-semibold">
          No Report Available
        </h3>

        <p className="mt-2 text-sm text-muted">
          The AI has not generated a client report yet.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      <Section
        title="Lead Qualification"
        icon={<Gauge className="h-5 w-5" />}
      >
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-white">{report.leadScore ?? '-'}</span>
            <span className="text-sm text-muted">/ 100</span>
          </div>

          {report.leadQuality && <LeadQualityBadge quality={report.leadQuality} />}

          {report.priority && (
            <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-muted">
              Priority: {report.priority}
            </span>
          )}
        </div>

        {report.nextAction && (
          <div className="mt-5 flex items-start gap-2 rounded-xl bg-white/[0.03] p-4 text-sm text-white">
            <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-orange-400" />
            <span>{report.nextAction}</span>
          </div>
        )}
      </Section>

      <Section
        title="Client Information"
        icon={<User className="h-5 w-5" />}
      >
        <div className="grid gap-6 md:grid-cols-2">

          <Field
            label="Full Name"
            value={report.name}
          />

          <Field
            label="Company"
            value={report.company}
          />

          <Field
            label="Email"
            value={report.email}
          />

          <Field
            label="Phone"
            value={report.phone}
          />

        </div>
      </Section>

      <Section
        title="Project"
        icon={<Briefcase className="h-5 w-5" />}
      >
        <div className="grid gap-6 md:grid-cols-2">

          <Field
            label="Business"
            value={report.business}
          />

          <Field
            label="Project Type"
            value={report.projectType}
          />

          <Field
            label="Current Website"
            value={report.currentWebsite}
          />

          <Field
            label="Branding"
            value={report.branding}
          />

        </div>
      </Section>

      <Section
        title="Budget & Timeline"
        icon={<DollarSign className="h-5 w-5" />}
      >
        <div className="grid gap-6 md:grid-cols-2">

          <Field
            label="Budget"
            value={report.budget}
          />

          <Field
            label="Timeline"
            value={report.timeline}
          />

          <Field
            label="Deadline"
            value={report.deadline}
          />

          <Field
            label="Urgency"
            value={report.urgency}
          />

        </div>
      </Section>

      <Section
        title="Location"
        icon={<MapPin className="h-5 w-5" />}
      >
        <div className="grid gap-6 md:grid-cols-3">
          <Field label="Country" value={report.country} />
          <Field label="State" value={report.state} />
          <Field label="City" value={report.city} />
        </div>
      </Section>

      <Section
        title="Goals"
        icon={<Target className="h-5 w-5" />}
      >
        <ListField
          title="Business Goals"
          items={report.goals}
        />
      </Section>

      <Section
        title="Pain Points"
        icon={<TriangleAlert className="h-5 w-5" />}
      >
        <ListField
          title="Pain Points"
          items={report.painPoints}
        />
      </Section>

      <Section
        title="Website Requirements"
        icon={<LayoutDashboard className="h-5 w-5" />}
      >
        <div className="space-y-6">
          <ListField
            title="Required Pages"
            items={report.requiredPages}
          />

          <ListField
            title="Features"
            items={report.features}
          />

          <ListField
            title="Integrations"
            items={report.integrations}
          />
        </div>
      </Section>

      <Section
        title="Marketing"
        icon={<Sparkles className="h-5 w-5" />}
      >
        <div className="grid gap-6 md:grid-cols-2">
          <Field
            label="Traffic"
            value={report.traffic}
          />

          <Field
            label="Marketing"
            value={report.marketing}
          />

          <Field
            label="SEO"
            value={report.seo}
          />

          <Field
            label="Hosting"
            value={report.hosting}
          />

          <Field
            label="Maintenance"
            value={report.maintenance}
          />
        </div>
      </Section>

      <Section
        title="AI Summary"
        icon={<FileText className="h-5 w-5" />}
      >
        <p className="whitespace-pre-wrap text-sm leading-7 text-white">
          {report.summary || 'No summary generated yet.'}
        </p>
      </Section>

      <Section
        title="Internal Notes"
        icon={<StickyNote className="h-5 w-5" />}
      >
        <p className="whitespace-pre-wrap text-sm leading-7 text-white">
          {report.notes || 'No notes available.'}
        </p>
      </Section>

    </div>
  );
}