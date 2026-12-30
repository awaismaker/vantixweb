import { ImageResponse } from 'next/og';
import { site } from '@/lib/site';

export const alt = `${site.name} — ${site.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/**
 * Social share card, generated at build time. Uses the same palette as the site
 * so the link preview and the page it opens feel like one thing.
 */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#0B0F19',
          padding: '72px',
          position: 'relative',
        }}
      >
        {/* ambient light */}
        <div
          style={{
            position: 'absolute',
            top: -260,
            left: -160,
            width: 720,
            height: 720,
            borderRadius: 9999,
            background: 'radial-gradient(circle, rgba(254,119,67,0.42) 0%, rgba(254,119,67,0) 68%)',
          }}
        />

        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 13,
              background: '#FE7743',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 26,
              fontWeight: 700,
              color: '#0B0F19',
            }}
          >
            V
          </div>
          <div style={{ fontSize: 30, fontWeight: 600, color: '#FFFFFF', letterSpacing: -0.8 }}>
            {site.wordmark}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              fontSize: 78,
              fontWeight: 700,
              color: '#FFFFFF',
              letterSpacing: -3.4,
              lineHeight: 1.02,
              maxWidth: 960,
            }}
          >
            We Build Digital Experiences That Grow Businesses.
          </div>
          <div style={{ marginTop: 28, fontSize: 27, color: '#9AA4B8', maxWidth: 820, lineHeight: 1.4 }}>
            Premium custom websites engineered for ambitious businesses.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid rgba(255,255,255,0.12)',
            paddingTop: 26,
            fontSize: 22,
            color: '#6B7688',
          }}
        >
          <span>{site.url.replace('https://', '')}</span>
          <span style={{ color: '#FE7743' }}>Book a discovery call</span>
        </div>
      </div>
    ),
    size,
  );
}
