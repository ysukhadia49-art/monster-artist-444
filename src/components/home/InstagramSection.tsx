import { ArrowUpRight } from 'lucide-react';
import { InstagramIcon } from '@/components/icons/InstagramIcon';
import type { InstagramPost, StoreSettings } from '@/types/database';

export function InstagramSection({
  posts,
  settings,
}: {
  posts: InstagramPost[];
  settings: StoreSettings;
}) {
  return (
    <section className="border-t border-white/10 bg-[#141414] py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end mb-10">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-acid">
              {'///'} @MONSTER_ARTIST_444
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold uppercase tracking-tight text-white sm:text-4xl">
              FROM THE STUDIO
            </h2>
          </div>

          <a
            href={settings.instagram_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 border border-acid bg-acid px-5 py-3 font-mono text-xs font-bold uppercase tracking-widest text-black hover:bg-white transition-colors"
          >
            <InstagramIcon className="h-4 w-4" /> Follow @monster_artist_444{' '}
            <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>

        {posts.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {posts.map((post) => (
              <a
                key={post.id}
                href={post.post_url || settings.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative aspect-square overflow-hidden border border-white/10 bg-[#080808]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={post.image_url}
                  alt={post.caption || 'Monster Artist 444 studio post'}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                {post.caption && (
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-3 opacity-0 group-hover:opacity-100 transition-opacity">
                    <p className="line-clamp-2 text-xs text-white">{post.caption}</p>
                  </div>
                )}
              </a>
            ))}
          </div>
        ) : (
          <div className="border border-white/15 bg-[#080808] p-10 text-center">
            <InstagramIcon className="mx-auto mb-3 h-8 w-8 text-acid" />
            <p className="font-display text-lg font-bold uppercase tracking-wide text-white">
              LIVE STUDIO BUILDS &amp; DROPS ON INSTAGRAM
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">
              Watch behind-the-scenes builds, lighting tests, and custom commissions directly
              on @monster_artist_444. Studio posts uploaded by the admin appear here.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
