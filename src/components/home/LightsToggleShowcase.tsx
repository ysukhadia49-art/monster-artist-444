'use client';

import React, { useState } from 'react';
import { Lightbulb, Power } from 'lucide-react';
import type { StoreSettings } from '@/types/database';

export function LightsToggleShowcase({ settings }: { settings: StoreSettings }) {
  const [lightsOn, setLightsOn] = useState(true);

  const onImg = settings.lights_on_image_url || '/images/products/monster-electric-blue.jpg';
  const offImg = settings.lights_off_image_url;

  return (
    <section className="border-t border-white/10 bg-[#141414] py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6 order-2 lg:order-1">
            <div className="relative aspect-[4/5] max-w-md mx-auto overflow-hidden border border-white/15 bg-[#080808]">
              {/* Lights ON layer */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={onImg}
                alt="Artwork with lights ON"
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
                  lightsOn ? 'opacity-100' : 'opacity-0'
                }`}
              />

              {/* Lights OFF layer */}
              <div
                className={`absolute inset-0 h-full w-full transition-opacity duration-500 ${
                  lightsOn ? 'opacity-0 pointer-events-none' : 'opacity-100'
                }`}
              >
                {offImg ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={offImg}
                    alt="Artwork with lights OFF"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="relative h-full w-full">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={onImg}
                      alt="Artwork ambient darkened preview"
                      className="h-full w-full object-cover brightness-[0.22] saturate-[0.25] contrast-125"
                    />
                    <div className="absolute bottom-4 left-4 right-4 border border-white/15 bg-[#080808]/90 px-3 py-2 text-center font-mono text-[10px] uppercase tracking-wider text-muted">
                      Ambient darkened preview — upload dedicated Lights-OFF photo in Admin
                    </div>
                  </div>
                )}
              </div>

              <div className="absolute top-4 left-4 border border-white/15 bg-[#080808]/90 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.2em]">
                STATE:{' '}
                <span className={lightsOn ? 'text-acid' : 'text-muted'}>
                  {lightsOn ? 'LIGHTS ON' : 'LIGHTS OFF'}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 order-1 lg:order-2 space-y-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-acid">
              {'///'} DUAL PERSONALITY
            </p>
            <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-white sm:text-5xl">
              BUILT FOR DAYLIGHT.
              <br />
              ALIVE IN THE DARK.
            </h2>
            <p className="text-sm sm:text-base text-muted leading-relaxed">
              Every piece holds its industrial silhouette in ambient light and transforms
              your room once powered on. Toggle the studio switch to inspect both states.
            </p>

            <div className="inline-flex border border-white/20 bg-[#080808] p-1">
              <button
                type="button"
                onClick={() => setLightsOn(true)}
                className={`flex items-center gap-2 px-5 py-3 font-mono text-xs font-bold uppercase tracking-widest transition-colors ${
                  lightsOn
                    ? 'bg-acid text-black'
                    : 'text-silver hover:text-white'
                }`}
              >
                <Lightbulb className="h-4 w-4" /> Lights ON
              </button>
              <button
                type="button"
                onClick={() => setLightsOn(false)}
                className={`flex items-center gap-2 px-5 py-3 font-mono text-xs font-bold uppercase tracking-widest transition-colors ${
                  !lightsOn
                    ? 'bg-white text-black'
                    : 'text-silver hover:text-white'
                }`}
              >
                <Power className="h-4 w-4" /> Lights OFF
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
