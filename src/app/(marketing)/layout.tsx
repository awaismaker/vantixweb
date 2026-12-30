import { SmoothScroll } from '@/components/providers/SmoothScroll';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { ChatWidget } from '@/components/chat/ChatWidget';

/**
 * Public site chrome.
 *
 * This is a route group, so it adds no URL segment - every page below still
 * lives at exactly the path it did before. It exists purely so that the
 * navbar, footer and Lenis smooth scrolling stop at the marketing boundary and
 * never reach the admin area.
 *
 * The chat widget is mounted here, once, rather than added to individual
 * pages - it needs to appear on every marketing page. It wraps the rest of
 * this chrome (rather than sitting beside it) so it can provide
 * ChatWidgetContext to everything below, letting a CTA anywhere on the page
 * - e.g. the homepage's "Start Your Project" - open the same chat overlay
 * instead of navigating away or duplicating its logic. It replaces the
 * voice-call widget (src/components/voice/VoiceWidget.tsx) as the site's
 * customer-facing assistant; that component is left in the codebase but no
 * longer rendered here.
 */
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <SmoothScroll>
      <ChatWidget>
        <Navbar />
        <main id="main">{children}</main>
        <Footer />
      </ChatWidget>
    </SmoothScroll>
  );
}
