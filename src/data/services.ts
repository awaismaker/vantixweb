import type { LucideIcon } from 'lucide-react';
import { PenTool, Code2, RefreshCw, Search, LifeBuoy } from 'lucide-react';

export type Service = {
  id: string;
  title: string;
  summary: string;
  detail: string;
  deliverables: string[];
  icon: LucideIcon;
};

export const services: Service[] = [
  {
    id: 'custom-web-design',
    title: 'Custom Web Design',
    summary:
      'A design system built around your business, your customers and the way they actually decide — not a theme with your logo dropped in.',
    detail:
      'We start with positioning and the buying decision, then design the pages that carry it. Type, spacing, colour and motion are chosen deliberately, documented, and handed over as a system you can grow into.',
    deliverables: [
      'Positioning & messaging framework',
      'Full desktop, tablet and mobile design',
      'Reusable component library',
      'Brand-consistent motion guidelines',
    ],
    icon: PenTool,
  },
  {
    id: 'web-development',
    title: 'Web Development',
    summary:
      'Hand-built front ends in Next.js and TypeScript. Fast, accessible, indexable, and maintainable long after launch.',
    detail:
      'Every build is server-rendered, typed end to end, and tested on real devices. No page builders, no plugin sprawl, no mystery code you cannot hand to another developer.',
    deliverables: [
      'Next.js App Router build',
      'Headless CMS so you can edit safely',
      'Analytics, forms and CRM wiring',
      'Deployment on a global edge network',
    ],
    icon: Code2,
  },
  {
    id: 'website-redesign',
    title: 'Website Redesign',
    summary:
      'Keep the rankings and the content you have earned. Replace everything that is costing you customers.',
    detail:
      'We audit what already works, map every URL so search equity survives the move, and rebuild the experience around conversion instead of guesswork.',
    deliverables: [
      'Technical & conversion audit',
      'Full redirect map and URL strategy',
      'Content migration',
      'Before/after performance report',
    ],
    icon: RefreshCw,
  },
  {
    id: 'seo-optimization',
    title: 'SEO Optimization',
    summary:
      'Technical foundations that let good content rank: clean markup, real speed, structured data, and pages built for intent.',
    detail:
      'Rankings follow architecture. We fix crawlability, Core Web Vitals, internal linking and schema, then build the location and service pages that capture buying intent.',
    deliverables: [
      'Technical SEO remediation',
      'Keyword & intent mapping',
      'Schema.org structured data',
      'Local SEO and Google Business setup',
    ],
    icon: Search,
  },
  {
    id: 'maintenance',
    title: 'Care & Maintenance',
    summary:
      'Updates, monitoring, backups and a person who answers. Your site stays fast and secure without you thinking about it.',
    detail:
      'Monthly care covers dependency updates, uptime and performance monitoring, off-site backups, security patching, and a block of hours for the changes your business needs.',
    deliverables: [
      'Uptime & Core Web Vitals monitoring',
      'Dependency and security updates',
      'Daily off-site backups',
      'Monthly content & design changes',
    ],
    icon: LifeBuoy,
  },
];
