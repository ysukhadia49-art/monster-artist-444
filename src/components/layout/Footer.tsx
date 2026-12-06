'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { MessageCircle, ArrowRight } from 'lucide-react';
import { InstagramIcon } from '@/components/icons/InstagramIcon';
import type { StoreSettings } from '@/types/database';
import { buildWhatsAppUrl } from '@/lib/utils/format';

export function Footer({ settings }: { settings: StoreSettings }) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    `Hi ${settings.brand_name}! I have a question about your illuminated can art.`
  );

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus('loading');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus('error');
        setMessage(data.error || 'Subscription failed.');
      } else {
        setStatus('success');
        setMessage('Subscribed to studio drops.');
        setEmail('');
      }
    } catch {
      setStatus('error');
      setMessage('Network error. Please try again.');
    }
  };

  return (
    <footer className="border-t border-white/10 bg-[#080808] pt-16 pb-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div className="space-y-4">
            <Link
              href="/"
              className="font-display text-xl font-bold uppercase tracking-[0.18em] text-white"
            >
              {settings.brand_name}
            </Link>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-acid">
              {settings.slogan}
            </p>
            <p className="text-sm text-muted leading-relaxed">
              Independent handmade decorative art transforming ordinary beverage cans into
              unique illuminated artwork. Handcrafted in India.
            </p>
            <div className="flex items-center gap-3 pt-2">
              <a
                href={settings.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 border border-white/15 bg-[#141414] px-3 py-2 font-mono text-xs uppercase tracking-wider text-white hover:border-acid hover:text-acid transition-colors"
              >
                <InstagramIcon className="h-4 w-4" /> Instagram
              </a>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border border-white/15 bg-[#141414] px-3 py-2 font-mono text-xs uppercase tracking-wider text-white hover:border-acid hover:text-acid transition-colors"
                >
                  <MessageCircle className="h-4 w-4" /> WhatsApp
                </a>
              )}
            </div>
          </div>

          {/* Shop Links */}
          <div>
            <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-white mb-4">
              Shop
            </h3>
            <ul className="space-y-2.5 text-sm text-muted">
              <li>
                <Link href="/shop" className="hover:text-acid transition-colors">
                  All Artworks
                </Link>
              </li>
              <li>
                <Link href="/collections" className="hover:text-acid transition-colors">
                  Collections
                </Link>
              </li>
              <li>
                <Link href="/custom-orders" className="hover:text-acid transition-colors">
                  Custom Orders
                </Link>
              </li>
              <li>
                <Link href="/account" className="hover:text-acid transition-colors">
                  Track Order &amp; Account
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-acid transition-colors">
                  Our Story
                </Link>
              </li>
            </ul>
          </div>

          {/* Policies & Support */}
          <div>
            <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-white mb-4">
              Policies &amp; Support
            </h3>
            <ul className="space-y-2.5 text-sm text-muted">
              <li>
                <Link href="/policies/shipping" className="hover:text-acid transition-colors">
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link href="/policies/returns" className="hover:text-acid transition-colors">
                  Return &amp; Refund Policy
                </Link>
              </li>
              <li>
                <Link href="/policies/privacy" className="hover:text-acid transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/policies/terms" className="hover:text-acid transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-acid transition-colors">
                  Contact Studio
                </Link>
              </li>
            </ul>
            {(settings.support_email || settings.contact_phone) && (
              <div className="mt-4 space-y-1 font-mono text-xs text-silver">
                {settings.support_email && <p>{settings.support_email}</p>}
                {settings.contact_phone && <p>{settings.contact_phone}</p>}
              </div>
            )}
          </div>

          {/* Newsletter */}
          <div>
            <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-white mb-4">
              Drop Alerts
            </h3>
            <p className="text-sm text-muted mb-4">
              Get notified when new limited-run illuminated cans drop.
            </p>
            <form onSubmit={handleSubscribe} className="flex flex-col gap-2">
              <div className="flex border border-white/20 bg-[#141414] focus-within:border-acid">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  aria-label="Newsletter email"
                  className="w-full bg-transparent px-3 py-2.5 text-sm text-white placeholder:text-muted focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={status === 'loading'}
                  aria-label="Subscribe"
                  className="bg-acid px-4 text-black hover:bg-white transition-colors disabled:opacity-50"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
              {message && (
                <p
                  className={`font-mono text-[11px] ${
                    status === 'success' ? 'text-acid' : 'text-neon-pink'
                  }`}
                >
                  {message}
                </p>
              )}
            </form>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 sm:flex-row">
          <p className="font-mono text-[11px] uppercase tracking-widest text-muted">
            &copy; {new Date().getFullYear()} {settings.brand_name}. ALL RIGHTS RESERVED.
          </p>
          <p className="font-mono text-[11px] uppercase tracking-widest text-muted">
            HANDCRAFTED / INDIA / 444
          </p>
        </div>
      </div>
    </footer>
  );
}
