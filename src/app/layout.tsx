import type { Metadata } from 'next';
import { Space_Grotesk, Inter, Space_Mono } from 'next/font/google';
import './globals.css';
import { StoreProvider } from '@/components/providers/StoreProvider';
import { AnnouncementBar } from '@/components/layout/AnnouncementBar';
import { Navbar } from '@/components/layout/Navbar';
import { CartDrawer } from '@/components/layout/CartDrawer';
import { Footer } from '@/components/layout/Footer';
import { WhatsAppButton } from '@/components/layout/WhatsAppButton';
import { CookieConsentAndAnalytics } from '@/components/layout/CookieConsentAndAnalytics';
import { getStoreSettings } from '@/lib/store/get-settings';

const spaceGrotesk = Space_Grotesk({
  variable: '--font-space-grotesk',
  subsets: ['latin'],
  weight: ['500', '700'],
});

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

const spaceMono = Space_Mono({
  variable: '--font-space-mono',
  subsets: ['latin'],
  weight: ['400', '700'],
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getStoreSettings();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const title = settings.seo_metadata?.title || `${settings.brand_name} — ${settings.slogan}`;
  const description =
    settings.seo_metadata?.description ||
    'Independent handmade decorative art transforming ordinary beverage cans into unique illuminated artwork. Handcrafted in India.';

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: title,
      template: `%s | ${settings.brand_name}`,
    },
    description,
    openGraph: {
      title,
      description,
      siteName: settings.brand_name,
      type: 'website',
      locale: 'en_IN',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
    alternates: {
      canonical: siteUrl,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getStoreSettings();

  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${inter.variable} ${spaceMono.variable}`}
    >
      <body className="grain-overlay min-h-screen bg-[#080808] text-white antialiased selection:bg-acid selection:text-black">
        <StoreProvider>
          <AnnouncementBar settings={settings} />
          <Navbar settings={settings} />
          <main className="min-h-[75vh]">{children}</main>
          <Footer settings={settings} />
          <CartDrawer />
          <WhatsAppButton
            whatsappNumber={settings.whatsapp_number}
            brandName={settings.brand_name}
          />
          <CookieConsentAndAnalytics />
        </StoreProvider>
      </body>
    </html>
  );
}
