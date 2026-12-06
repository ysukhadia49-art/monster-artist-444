import Link from 'next/link';

export function BrandStory() {
  return (
    <section className="border-t border-white/10 bg-[#080808] py-24">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-acid">
          {'///'} STUDIO PHILOSOPHY
        </p>
        <h2 className="mt-3 font-display text-3xl font-bold uppercase tracking-tight text-white sm:text-5xl">
          WE SEE ART WHERE OTHERS SEE WASTE.
        </h2>
        <p className="mx-auto mt-6 max-w-2xl text-base text-silver leading-relaxed">
          MONSTER ARTIST 444 is an independent decorative art studio turning everyday
          aluminium beverage cans into illuminated sculptures. Each can is cleaned,
          hand-worked, perforated, and fitted with internal lighting by hand — preserving
          the raw industrial character of the original material while giving it a second
          life on your desk or wall.
        </p>
        <div className="mt-8 flex justify-center gap-4">
          <Link
            href="/about"
            className="border border-white/25 px-6 py-3 font-mono text-xs uppercase tracking-[0.2em] text-white hover:border-acid hover:text-acid transition-colors"
          >
            Read Studio Story
          </Link>
        </div>
      </div>
    </section>
  );
}
