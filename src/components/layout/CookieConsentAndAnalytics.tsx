'use client';

import React, { useEffect, useState } from 'react';
import Script from 'next/script';

const CONSENT_KEY = 'ma444_analytics_consent';

export function CookieConsentAndAnalytics() {
  const [consent, setConsent] = useState<'accepted' | 'declined' | null>(null);
  const [mounted, setMounted] = useState(false);

  const gaId = process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID;
  const metaPixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID;

  useEffect(() => {
    setMounted(true);
    try {
      const saved = localStorage.getItem(CONSENT_KEY);
      if (saved === 'accepted' || saved === 'declined') {
        setConsent(saved);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleChoice = (choice: 'accepted' | 'declined') => {
    setConsent(choice);
    try {
      localStorage.setItem(CONSENT_KEY, choice);
    } catch {
      // ignore
    }
  };

  if (!mounted) return null;

  return (
    <>
      {consent === 'accepted' && gaId && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
            strategy="afterInteractive"
          />
          <Script id="ga4-init" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${gaId}');
            `}
          </Script>
        </>
      )}

      {consent === 'accepted' && metaPixelId && (
        <Script id="meta-pixel-init" strategy="afterInteractive">
          {`
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${metaPixelId}');
            fbq('track', 'PageView');
          `}
        </Script>
      )}

      {consent === null && (gaId || metaPixelId) && (
        <div className="fixed bottom-4 left-4 z-40 max-w-sm border border-white/15 bg-[#141414]/95 p-4 backdrop-blur-md shadow-2xl">
          <p className="font-mono text-[11px] uppercase tracking-wider text-white">
            Analytics &amp; Cookies
          </p>
          <p className="mt-1.5 text-xs text-muted">
            We use optional analytics to understand product views and checkout performance.
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => handleChoice('accepted')}
              className="bg-acid px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-black hover:bg-white"
            >
              Accept
            </button>
            <button
              type="button"
              onClick={() => handleChoice('declined')}
              className="border border-white/20 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-silver hover:text-white"
            >
              Decline
            </button>
          </div>
        </div>
      )}
    </>
  );
}
