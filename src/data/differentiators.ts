import type { LucideIcon } from 'lucide-react';
import { Gem, Zap, Blocks, TrendingUp } from 'lucide-react';

export type Differentiator = {
  id: string;
  title: string;
  headline: string;
  body: string;
  proof: { label: string; value: string }[];
  icon: LucideIcon;
};

/** Powers the "Why Businesses Choose Us" cinematic scroll section. */
export const differentiators: Differentiator[] = [
  {
    id: 'premium-design',
    title: 'Premium Design',
    headline: 'Design that raises what you can charge.',
    body:
      'Every site is art-directed from scratch — typography, spacing, colour and motion chosen for your business and nobody else’s. The result does quiet, constant work: it makes a serious price feel reasonable before a single word of your pitch.',
    proof: [
      { label: 'Templates used', value: 'Zero' },
      { label: 'Design systems delivered', value: '100%' },
    ],
    icon: Gem,
  },
  {
    id: 'lightning-performance',
    title: 'Lightning Performance',
    headline: 'Fast enough that nobody notices the loading.',
    body:
      'We set a performance budget at the start of the build and hold every commit to it. Server-rendered pages, modern image formats, no plugin sprawl, deployed to a global edge network — because on mobile, speed is the first impression.',
    proof: [
      { label: 'Lighthouse target', value: '95+' },
      { label: 'Typical mobile LCP', value: 'Under 1.2s' },
    ],
    icon: Zap,
  },
  {
    id: 'custom-development',
    title: 'Custom Development',
    headline: 'Hand-built code you actually own.',
    body:
      'Next.js and TypeScript, written by the people who designed it. No page builders, no plugin dependency chains, no mystery code. When you outgrow us — or simply want a second opinion — any competent developer can pick it up.',
    proof: [
      { label: 'Stack', value: 'Next.js · TS' },
      { label: 'Vendor lock-in', value: 'None' },
    ],
    icon: Blocks,
  },
  {
    id: 'growth-focus',
    title: 'Growth Focus',
    headline: 'Judged on your numbers, not our portfolio.',
    body:
      'We agree what success looks like during discovery — bookings, qualified leads, revenue per visitor — then design toward it and measure it after launch. A beautiful site that does not move those numbers is a failed project.',
    proof: [
      { label: 'Metrics agreed upfront', value: 'Always' },
      { label: 'Post-launch monitoring', value: '30 days' },
    ],
    icon: TrendingUp,
  },
];
