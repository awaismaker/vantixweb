/**
 * Single source of truth for brand + contact details.
 * Change these values and the whole site (nav, footer, SEO, schema) follows.
 */
export const site = {
  name: "Vantix Web",
  legalName: "Vantix Web Studio LLC",
  wordmark: "Vantix Web",
  tagline: "Premium web design & development studio",
  description:
    "Vantix Web is a web design and development studio building premium, high-performance websites for ambitious businesses that want to stand out, attract more customers, and grow faster.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://vantagestudio.com",
  email: "vantixweb.agency@gmail.com",
  phone: "03034947190",
  phoneHref: "+923034947190",
  location: "Remote — serving clients across North America & Europe",
  founded: "2019",
  locale: "en_US",
  twitter: "@vantixwebaa",
} as const;

export type NavItem = { label: string; href: string };

export const nav: NavItem[] = [
  { label: 'Work', href: '/work' },
  { label: 'Services', href: '/services' },
  { label: 'About', href: '/about' },
  { label: 'Investment', href: '/investment' },
  { label: 'Insights', href: '/insights' },
  { label: 'Contact', href: '/contact' },
];

export const footerNav: { title: string; items: NavItem[] }[] = [
  {
    title: 'Studio',
    items: [
      { label: 'About', href: '/about' },
      { label: 'Our Work', href: '/work' },
      { label: 'Insights', href: '/insights' },
      { label: 'Contact', href: '/contact' },
    ],
  },
  {
    title: 'Services',
    items: [
      { label: 'Custom Web Design', href: '/services#custom-web-design' },
      { label: 'Web Development', href: '/services#web-development' },
      { label: 'Website Redesign', href: '/services#website-redesign' },
      { label: 'SEO Optimization', href: '/services#seo-optimization' },
      { label: 'Care & Maintenance', href: '/services#maintenance' },
    ],
  },
  {
    title: 'Company',
    items: [
      { label: 'Website Investment', href: '/investment' },
      { label: 'Privacy Policy', href: '/privacy' },
      { label: 'Terms & Conditions', href: '/terms' },
    ],
  },
];

export const socials: { label: string; href: string }[] = [
  { label: 'X', href: 'https://x.com/vantixwebaa' },
  { label: 'Facebook', href: 'https://www.facebook.com/profile.php?id=61594449703848' },
  { label: 'TikTok', href: 'https://www.tiktok.com/@vantixweb2' },
  { label: 'Instagram', href: 'https://www.instagram.com/vantixweb.agency/' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/vantix-web-455748459/' },
];
