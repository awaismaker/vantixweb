export type ProcessStep = {
  step: number;
  title: string;
  duration: string;
  summary: string;
  points: string[];
};

export const processSteps: ProcessStep[] = [
  {
    step: 1,
    title: 'Discovery',
    duration: 'Week 1',
    summary:
      'We learn how your business actually makes money, who you are competing against, and what a good month looks like.',
    points: ['Stakeholder call', 'Competitor & market review', 'Analytics audit', 'Success metrics agreed'],
  },
  {
    step: 2,
    title: 'Strategy',
    duration: 'Week 1–2',
    summary:
      'Positioning, message hierarchy and sitemap. We decide what each page has to do before anything gets designed.',
    points: ['Positioning statement', 'Page-by-page brief', 'Sitemap & URL plan', 'Keyword & intent map'],
  },
  {
    step: 3,
    title: 'Design',
    duration: 'Week 2–4',
    summary:
      'Art direction, then full page design across every breakpoint. You review real screens, not mood boards.',
    points: ['Art direction concept', 'Full responsive design', 'Component system', 'Motion direction'],
  },
  {
    step: 4,
    title: 'Development',
    duration: 'Week 3–6',
    summary:
      'Hand-built in Next.js and TypeScript with a performance budget from the first commit, on a staging URL you can watch.',
    points: ['Component build', 'CMS & integrations', 'Accessibility pass', 'Cross-device QA'],
  },
  {
    step: 5,
    title: 'Launch',
    duration: 'Week 6+',
    summary:
      'Deployment, redirects, tracking and a walkthrough so your team owns it. Then we watch the numbers with you.',
    points: ['Redirects & SEO checks', 'Analytics verification', 'Team training session', '30-day monitoring'],
  },
];
