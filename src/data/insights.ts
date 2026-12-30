export type Insight = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  date: string;
  readingTime: string;
  author: string;
  /** Plain paragraphs and h2 headings, kept simple on purpose. */
  body: { type: 'h2' | 'p' | 'ul'; content: string | string[] }[];
};

export const insights: Insight[] = [
  {
    slug: 'what-a-website-should-cost',
    title: 'What a website should actually cost in 2026',
    excerpt:
      'Why the same brief returns quotes of $500 and $50,000 — and how to work out which end of that range your business genuinely needs.',
    category: 'Investment',
    date: '2026-06-18',
    readingTime: '7 min read',
    author: 'Vantage Studio',
    body: [
      {
        type: 'p',
        content:
          'Ask five providers to build "a website for my business" and you will get quotes an order of magnitude apart. That is not because four of them are lying. It is because the word website describes anything from a single page you assemble yourself in an afternoon to a bespoke application that becomes your primary sales channel.',
      },
      { type: 'h2', content: 'Price follows the decision, not the page count' },
      {
        type: 'p',
        content:
          'The useful question is not how many pages you need. It is how much a single customer is worth, and how many of them arrive through your website. A dental practice where one new patient is worth $1,200 over their lifetime is in a completely different conversation from a hobby storefront selling $18 candles.',
      },
      {
        type: 'p',
        content:
          'If your website has to compete — because you are buying ads, fighting for local search results, or selling a premium service where first impressions decide the deal — the cost of a mediocre site is measured in lost customers every month, not in the invoice.',
      },
      { type: 'h2', content: 'What you are actually paying for' },
      {
        type: 'ul',
        content: [
          'Strategy: deciding what each page has to accomplish before anyone opens a design tool.',
          'Design: original art direction rather than a theme with your logo dropped into it.',
          'Engineering: speed, accessibility and search fundamentals built in from the first commit.',
          'Integration: connecting the site to the systems your business already runs on.',
          'Ownership: code and content you can hand to any competent developer later.',
        ],
      },
      { type: 'h2', content: 'A rough, honest guide' },
      {
        type: 'p',
        content:
          'Under $1,000 buys a well-built small site: a handful of pages, a contact form, sound fundamentals. Between $1,500 and $3,000 you get a full marketing site with a CMS, real SEO structure and lead capture wired into your CRM. Above $3,000 you are paying for art direction, custom interaction design and functionality specific to your business. Beyond roughly $10,000 you are usually buying software with a marketing site attached.',
      },
      {
        type: 'p',
        content:
          'The wrong move is buying more than your business can use yet. The equally wrong move is spending three years on a template while competitors take the customers who searched for you.',
      },
    ],
  },
  {
    slug: 'speed-is-a-feature',
    title: 'Speed is a feature your customers feel before they see anything',
    excerpt:
      'A second of load time is the most expensive second on your website. Here is what actually causes it and what genuinely fixes it.',
    category: 'Performance',
    date: '2026-05-02',
    readingTime: '6 min read',
    author: 'Vantage Studio',
    body: [
      {
        type: 'p',
        content:
          'Every study on the subject lands in the same place: as load time rises, conversion falls, and it falls hardest in the first three seconds. What the studies cannot show you is the feeling — the small, unconscious judgement a visitor makes about whether a business is competent, before a single word is read.',
      },
      { type: 'h2', content: 'Where the time usually goes' },
      {
        type: 'ul',
        content: [
          'Uncompressed hero images, frequently several megabytes, shipped at desktop size to phones.',
          'Plugin sprawl, where a dozen add-ons each load their own copy of the same library.',
          'Third-party scripts: chat widgets, heat maps, four analytics tools nobody reads.',
          'Render-blocking fonts and stylesheets that delay the first meaningful paint.',
          'Shared hosting responding slowly before a single asset has been requested.',
        ],
      },
      { type: 'h2', content: 'What actually fixes it' },
      {
        type: 'p',
        content:
          'Server-render the page so meaningful content arrives in the first response. Serve modern image formats at the size each device requests. Set a performance budget and hold the build to it. Audit third-party scripts ruthlessly — most of them are optional, and each one is someone else\'s code slowing down your business.',
      },
      { type: 'h2', content: 'Measure what visitors experience' },
      {
        type: 'p',
        content:
          'Lab scores are a diagnostic, not a goal. Core Web Vitals from real visitors — Largest Contentful Paint, Interaction to Next Paint, Cumulative Layout Shift — tell you what people actually got, on the phone they actually own, on the network they were actually using.',
      },
    ],
  },
  {
    slug: 'redesign-without-losing-rankings',
    title: 'How to redesign without losing your search rankings',
    excerpt:
      'Most traffic collapses after a redesign are entirely preventable. The prevention happens weeks before launch day.',
    category: 'SEO',
    date: '2026-03-24',
    readingTime: '8 min read',
    author: 'Vantage Studio',
    body: [
      {
        type: 'p',
        content:
          'The story is common enough to be a cliché: a business launches a beautiful new website and watches organic traffic fall by half. The design was not the problem. The migration was.',
      },
      { type: 'h2', content: 'Start with an inventory' },
      {
        type: 'p',
        content:
          'Before anything is designed, export every URL that has earned an impression in the last twelve months, along with its traffic, rankings and backlinks. That list is an asset. Any page on it either survives the redesign or gets a permanent redirect to its closest equivalent.',
      },
      { type: 'h2', content: 'Protect what already works' },
      {
        type: 'ul',
        content: [
          'Keep URLs identical wherever you can — a redirect is a small tax you should only pay when necessary.',
          'Preserve title tags and heading structure on pages that already rank well.',
          'Migrate the full content of ranking pages, not a shortened marketing version.',
          'Carry over structured data, and extend it rather than replacing it.',
          'Keep internal links pointing at the pages that earn traffic.',
        ],
      },
      { type: 'h2', content: 'Launch week discipline' },
      {
        type: 'p',
        content:
          'Test every redirect on staging. Confirm the new site is crawlable the moment DNS moves — a stray noindex tag left over from staging is the single most common self-inflicted disaster. Submit the new sitemap, then watch Search Console daily for a fortnight and fix what surfaces.',
      },
      {
        type: 'p',
        content:
          'Done properly, a redesign usually improves rankings, because speed, structure and internal linking all improve at once. The collapse everyone fears is a project management failure, not an inevitability.',
      },
    ],
  },
  {
    slug: 'homepage-that-converts',
    title: 'The five things a homepage must do in the first eight seconds',
    excerpt:
      'A homepage is not a brochure cover. It is an argument, and it has to make the first half of it almost instantly.',
    category: 'Conversion',
    date: '2026-01-15',
    readingTime: '5 min read',
    author: 'Vantage Studio',
    body: [
      {
        type: 'p',
        content:
          'Visitors do not read a homepage. They scan it, decide whether you are plausibly the right choice, and either continue or leave. Everything below the fold only matters if the top of the page earns it.',
      },
      { type: 'h2', content: 'One: say what you do, in their words' },
      {
        type: 'p',
        content:
          'Not your positioning statement. Not a metaphor. The sentence a customer would use to describe the problem you solve. If a stranger cannot repeat it back after five seconds, rewrite it.',
      },
      { type: 'h2', content: 'Two: make it obvious who it is for' },
      {
        type: 'p',
        content:
          'Naming your customer narrowly feels like turning business away. In practice it increases enquiries, because the right people recognise themselves immediately and the wrong ones stop wasting your time.',
      },
      { type: 'h2', content: 'Three: show proof before persuasion' },
      {
        type: 'p',
        content:
          'Client names, real numbers, recognisable work. Proof placed early does more than three paragraphs of adjectives placed anywhere.',
      },
      { type: 'h2', content: 'Four: offer exactly one primary action' },
      {
        type: 'p',
        content:
          'Two competing buttons of equal weight is a decision you have handed to the visitor. Choose the action you want most, give it visual priority, and make the secondary option quieter.',
      },
      { type: 'h2', content: 'Five: load fast enough to be judged at all' },
      {
        type: 'p',
        content:
          'None of the four points above survive a four-second load on a phone. Speed is not a technical detail sitting underneath the message — on mobile, it is the first thing the message has to get past.',
      },
    ],
  },
];

export function getInsight(slug: string) {
  return insights.find((i) => i.slug === slug);
}
