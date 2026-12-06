'use client';

import React from 'react';
import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl } from '@/lib/utils/format';

export function WhatsAppButton({
  whatsappNumber,
  brandName,
  prefillMessage,
}: {
  whatsappNumber: string;
  brandName: string;
  prefillMessage?: string;
}) {
  const defaultMsg =
    prefillMessage || `Hi ${brandName}! I'd like to know more about your illuminated can art.`;
  const url = buildWhatsAppUrl(whatsappNumber, defaultMsg);

  if (!url) {
    // WhatsApp number not configured yet by admin -> route to /contact without inventing a phone number
    return (
      <Link
        href="/contact"
        aria-label="Contact Studio Support"
        className="fixed bottom-5 right-5 z-30 flex h-12 w-12 items-center justify-center border border-white/20 bg-[#141414]/90 text-white backdrop-blur-md hover:border-acid hover:text-acid transition-colors shadow-xl"
      >
        <MessageCircle className="h-5 w-5" />
      </Link>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp Support"
      className="fixed bottom-5 right-5 z-30 flex h-12 items-center gap-2 border border-acid/50 bg-[#141414]/95 px-4 text-white backdrop-blur-md hover:bg-acid hover:text-black transition-colors shadow-xl"
    >
      <MessageCircle className="h-5 w-5 text-acid group-hover:text-black" />
      <span className="hidden sm:inline font-mono text-xs uppercase tracking-widest">
        WhatsApp
      </span>
    </a>
  );
}
