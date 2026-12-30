'use client';

import { User, Mail, Clock } from 'lucide-react';

type VoiceReportRow = {
  id: string;
  client: string;
  email: string;
  budget: string;
  status: 'Completed' | 'Thinking' | 'In Progress';
  duration: string;
};

type ReportsTableProps = {
  reports: VoiceReportRow[];
};

const statusStyles: Record<VoiceReportRow['status'], string> = {
  Completed:
    'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
  Thinking:
    'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20',
  'In Progress':
    'bg-blue-500/10 text-blue-400 border border-blue-500/20',
};

export function ReportsTable({ reports }: ReportsTableProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-ink-2">
      <div className="overflow-x-auto">
        <table className="w-full">

          <thead className="border-b border-line bg-ink-3">
            <tr className="text-left text-xs uppercase tracking-wider text-muted">
              <th className="px-6 py-4">Client</th>
              <th className="px-6 py-4">Budget</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Duration</th>
            </tr>
          </thead>

          <tbody>

            {reports.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-6 py-16 text-center text-muted"
                >
                  No conversations yet.
                </td>
              </tr>
            ) : (
              reports.map((report) => (
                <tr
                  key={report.id}
                  className="border-b border-line transition-colors hover:bg-white/5"
                >
                  <td className="px-6 py-5">

                    <div className="flex items-center gap-4">

                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-orange-500/10">
                        <User className="h-5 w-5 text-orange-400" />
                      </div>

                      <div>

                        <div className="font-medium text-bone">
                          {report.client}
                        </div>

                        <div className="mt-1 flex items-center gap-2 text-xs text-muted">
                          <Mail className="h-3.5 w-3.5" />
                          {report.email}
                        </div>

                      </div>

                    </div>

                  </td>

                  <td className="px-6 py-5 font-medium">
                    {report.budget}
                  </td>

                  <td className="px-6 py-5">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyles[report.status]}`}
                    >
                      {report.status}
                    </span>
                  </td>

                  <td className="px-6 py-5">

                    <div className="flex items-center gap-2 text-muted">

                      <Clock className="h-4 w-4" />

                      {report.duration}

                    </div>

                  </td>
                </tr>
              ))
            )}

          </tbody>

        </table>
      </div>
    </div>
  );
}