'use client';

import React, { useState } from 'react';
import { MoveHorizontal } from 'lucide-react';
import type { StoreSettings } from '@/types/database';

export function BeforeAfterSlider({ settings }: { settings: StoreSettings }) {
  const [position, setPosition] = useState(50);

  const beforeImg = settings.before_image_url;
  const afterImg = settings.after_image_url || '/images/products/monster-electric-blue.jpg';

  return (
    <section className="border-t border-white/10 bg-[#141414] py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-acid">
              {'///'} THE PROCESS
            </p>
            <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-white sm:text-5xl">
              FROM WASTE TO ART.
            </h2>
            <p className="text-sm sm:text-base text-muted leading-relaxed">
              Slide to compare an ordinary discarded beverage can against the finished
              hand-perforated, internally illuminated studio piece.
            </p>
            <div className="flex items-center gap-4 pt-2 font-mono text-xs uppercase tracking-widest">
              <span className="text-silver">01. Raw Can</span>
              <span className="text-white/30">→</span>
              <span className="text-acid">02. Illuminated Art</span>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="relative aspect-[4/3] w-full overflow-hidden border border-white/15 bg-[#080808] select-none">
              {/* AFTER IMAGE (Full Background) */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={afterImg}
                alt="Finished illuminated beverage can artwork"
                className="h-full w-full object-cover"
              />
              <span className="absolute right-4 top-4 border border-acid/40 bg-[#080808]/90 px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest text-acid">
                AFTER • ARTWORK
              </span>

              {/* BEFORE IMAGE (Clipped) */}
              <div
                className="absolute inset-0 overflow-hidden border-r-2 border-acid"
                style={{ width: `${position}%` }}
              >
                {beforeImg ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={beforeImg}
                    alt="Ordinary beverage can before transformation"
                    className="h-full w-full max-w-none object-cover"
                    style={{ width: '100%' }}
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-[#101010] p-6 text-center">
                    <div className="border border-dashed border-white/20 p-6">
                      <p className="font-mono text-xs uppercase tracking-[0.2em] text-silver">
                        RAW ALUMINIUM CAN
                      </p>
                      <p className="mt-2 font-mono text-[11px] text-muted">
                        Upload studio &ldquo;Before&rdquo; photo in Admin Settings
                      </p>
                    </div>
                  </div>
                )}
                <span className="absolute left-4 top-4 border border-white/20 bg-[#080808]/90 px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest text-silver">
                  BEFORE • RAW CAN
                </span>
              </div>

              {/* Slider Handle */}
              <div
                className="pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center border border-acid bg-[#080808] text-acid shadow-lg"
                style={{ left: `${position}%` }}
              >
                <MoveHorizontal className="h-4 w-4" />
              </div>

              {/* Range Input */}
              <input
                type="range"
                min={5}
                max={95}
                value={position}
                onChange={(e) => setPosition(Number(e.target.value))}
                aria-label="Compare before and after transformation"
                className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
