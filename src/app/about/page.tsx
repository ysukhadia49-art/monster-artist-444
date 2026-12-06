import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export const metadata: Metadata = {
  title: 'About Studio',
  description: 'We see art where others see waste. Independent handmade illuminated can art from India.',
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8 space-y-12">
      <div className="border-b border-white/10 pb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-acid">
          {'///'} HANDCRAFTED / INDIA / 444
        </p>
        <h1 className="mt-3 font-display text-4xl font-bold uppercase tracking-tight text-white sm:text-6xl">
          WE SEE ART WHERE OTHERS SEE WASTE.
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="space-y-4 text-silver leading-relaxed">
          <p>
            MONSTER ARTIST 444 is an independent decorative art brand built around a simple
            idea: everyday beverage cans deserve more than a bin.
          </p>
          <p>
            Every piece is crafted by hand — cleaned, prepared, perforated or cut, and
            paired with restrained internal illumination. Surface character and subtle
            handmade variations are part of each artwork&apos;s identity, making every
            finished can distinct.
          </p>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-acid pt-2">
            NOT JUST A CAN. IT&apos;S ART.
          </p>
        </div>

        <div className="border border-white/15 bg-[#141414] overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/products/monster-electric-blue.jpg"
            alt="Monster Artist 444 handcrafted illuminated can"
            className="h-full w-full object-cover"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-4 border-t border-white/10 pt-8">
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 bg-acid px-6 py-3 font-mono text-xs font-bold uppercase tracking-widest text-black hover:bg-white"
        >
          Shop Artworks <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          href="/custom-orders"
          className="border border-white/25 px-6 py-3 font-mono text-xs uppercase tracking-widest text-white hover:border-acid hover:text-acid"
        >
          Request Custom Piece
        </Link>
      </div>
    </div>
  );
}
