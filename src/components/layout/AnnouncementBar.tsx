import Link from 'next/link';
import type { StoreSettings } from '@/types/database';

export function AnnouncementBar({ settings }: { settings: StoreSettings }) {
  if (!settings.announcement_active || !settings.announcement_text) {
    return null;
  }

  const content = (
    <div className="bg-[#141414] border-b border-white/10 px-4 py-2 text-center">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-silver">
        <span className="text-acid mr-2">{'///'}</span>
        {settings.announcement_text}
      </p>
    </div>
  );

  if (settings.announcement_link) {
    return (
      <Link href={settings.announcement_link} className="block hover:bg-white/5 transition-colors">
        {content}
      </Link>
    );
  }

  return content;
}
