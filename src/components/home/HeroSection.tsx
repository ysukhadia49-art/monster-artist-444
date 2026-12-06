'use client';

import React, { useRef } from 'react';
import Link from 'next/link';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import type { StoreSettings } from '@/types/database';

export function HeroSection({ settings }: { settings: StoreSettings }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start'],
  });

  const imageY = useTransform(scrollYProgress, [0, 1], ['0%', '12%']);
  const imageScale = useTransform(scrollYProgress, [0, 1], [1, 1.06]);

  return (
    <section
      ref={containerRef}
      className="relative -mt-16 flex min-h-[92vh] w-full items-center overflow-hidden bg-[#080808] pt-24 pb-16"
    >
      {/* Subtle radial industrial ambient light */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[10%] top-1/2 h-[520px] w-[520px] -translate-y-1/2 rounded-full bg-electric/15 blur-[140px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-[5%] bottom-10 h-[340px] w-[340px] rounded-full bg-acid/5 blur-[120px]"
      />

      <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left Copy */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="lg:col-span-7 space-y-6"
        >
          <div className="inline-flex items-center gap-2 border border-white/15 bg-[#141414]/80 px-3 py-1.5">
            <span className="h-1.5 w-1.5 bg-acid" />
            <span className="font-mono text-[11px] uppercase tracking-[0.25em] text-silver">
              HANDCRAFTED / INDIA / 444
            </span>
          </div>

          <h1 className="font-display text-5xl font-bold uppercase leading-[0.94] tracking-tight text-white sm:text-6xl lg:text-7xl">
            ORDINARY CANS.
            <br />
            <span className="text-acid">EXTRAORDINARY</span> ART.
          </h1>

          <p className="max-w-xl text-base text-silver sm:text-lg leading-relaxed">
            {settings.hero_subheading}
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 bg-acid px-7 py-4 font-mono text-xs font-bold uppercase tracking-[0.2em] text-black hover:bg-white transition-colors"
            >
              SHOP THE DROP <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/custom-orders"
              className="inline-flex items-center gap-2 border border-white/25 bg-[#141414]/70 px-7 py-4 font-mono text-xs font-bold uppercase tracking-[0.2em] text-white hover:border-acid hover:text-acid transition-colors"
            >
              <Sparkles className="h-4 w-4 text-acid" /> CUSTOMIZE YOUR ART
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-6 max-w-lg">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
                Material
              </p>
              <p className="mt-1 font-mono text-xs uppercase text-white">
                Upcycled Cans
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
                Build
              </p>
              <p className="mt-1 font-mono text-xs uppercase text-white">
                100% Handmade
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
                Edition
              </p>
              <p className="mt-1 font-mono text-xs uppercase text-acid">
                Studio 444
              </p>
            </div>
          </div>
        </motion.div>

        {/* Right Product Showcase */}
        <div className="lg:col-span-5">
          <motion.div
            style={{ y: imageY, scale: imageScale }}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="relative mx-auto aspect-[3/4] max-w-md overflow-hidden border border-white/15 bg-[#141414]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/products/monster-electric-blue.jpg"
              alt="Monster Artist 444 Illuminated Can Art"
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080808] via-transparent to-transparent opacity-60" />
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between border border-white/15 bg-[#080808]/85 px-4 py-2.5 backdrop-blur-md">
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-silver">
                MONSTER ELECTRIC BLUE
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-acid">
                ILLUMINATED
              </span>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
