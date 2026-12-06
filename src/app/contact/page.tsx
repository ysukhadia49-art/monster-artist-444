import type { Metadata } from 'next';
import Link from 'next/link';
import { Mail, MessageCircle, Phone } from 'lucide-react';
import { InstagramIcon } from '@/components/icons/InstagramIcon';
import { getStoreSettings } from '@/lib/store/get-settings';
import { buildWhatsAppUrl } from '@/lib/utils/format';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Contact Studio',
  description: 'Get in touch with MONSTER ARTIST 444 for orders, custom commissions, and support.',
};

export default async function ContactPage() {
  const settings = await getStoreSettings();
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    `Hi ${settings.brand_name}! I have a question.`
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 space-y-10">
      <div className="border-b border-white/10 pb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-acid">
          {'///'} STUDIO SUPPORT
        </p>
        <h1 className="mt-2 font-display text-4xl font-bold uppercase tracking-tight text-white sm:text-5xl">
          CONTACT {settings.brand_name}
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <a
          href={settings.instagram_url}
          target="_blank"
          rel="noopener noreferrer"
          className="border border-white/15 bg-[#141414] p-6 hover:border-acid transition-colors space-y-2"
        >
          <InstagramIcon className="h-6 w-6 text-acid" />
          <h2 className="font-display text-lg font-bold uppercase text-white">Instagram</h2>
          <p className="font-mono text-xs text-muted">@monster_artist_444</p>
        </a>

        {whatsappUrl ? (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="border border-white/15 bg-[#141414] p-6 hover:border-acid transition-colors space-y-2"
          >
            <MessageCircle className="h-6 w-6 text-acid" />
            <h2 className="font-display text-lg font-bold uppercase text-white">WhatsApp</h2>
            <p className="font-mono text-xs text-muted">Direct Studio Support</p>
          </a>
        ) : (
          <div className="border border-white/15 bg-[#141414] p-6 space-y-2">
            <MessageCircle className="h-6 w-6 text-muted" />
            <h2 className="font-display text-lg font-bold uppercase text-white">WhatsApp</h2>
            <p className="font-mono text-xs text-muted">
              WhatsApp support number can be configured in Admin Website Settings.
            </p>
          </div>
        )}

        {settings.support_email && (
          <a
            href={`mailto:${settings.support_email}`}
            className="border border-white/15 bg-[#141414] p-6 hover:border-acid transition-colors space-y-2"
          >
            <Mail className="h-6 w-6 text-acid" />
            <h2 className="font-display text-lg font-bold uppercase text-white">Email</h2>
            <p className="font-mono text-xs text-muted">{settings.support_email}</p>
          </a>
        )}

        {settings.contact_phone && (
          <div className="border border-white/15 bg-[#141414] p-6 space-y-2">
            <Phone className="h-6 w-6 text-acid" />
            <h2 className="font-display text-lg font-bold uppercase text-white">Phone</h2>
            <p className="font-mono text-xs text-muted">{settings.contact_phone}</p>
          </div>
        )}
      </div>

      <div className="border border-white/10 bg-[#141414] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-bold uppercase text-white">
            Looking for a custom artwork?
          </h3>
          <p className="text-sm text-muted">
            Use our custom order builder to specify your beverage can, lighting colour, and text.
          </p>
        </div>
        <Link
          href="/custom-orders"
          className="bg-acid px-5 py-3 font-mono text-xs font-bold uppercase tracking-widest text-black hover:bg-white shrink-0"
        >
          Custom Builder
        </Link>
      </div>
    </div>
  );
}
