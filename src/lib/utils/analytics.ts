declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

export function trackEvent(
  eventName: 'view_item' | 'add_to_cart' | 'begin_checkout' | 'purchase',
  params: Record<string, unknown>
) {
  if (typeof window === 'undefined') return;
  try {
    const consent = localStorage.getItem('ma444_analytics_consent');
    if (consent !== 'accepted') return;

    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, params);
    }

    if (typeof window.fbq === 'function') {
      const fbMap: Record<string, string> = {
        view_item: 'ViewContent',
        add_to_cart: 'AddToCart',
        begin_checkout: 'InitiateCheckout',
        purchase: 'Purchase',
      };
      window.fbq('track', fbMap[eventName] || eventName, params);
    }
  } catch {
    // ignore
  }
}
