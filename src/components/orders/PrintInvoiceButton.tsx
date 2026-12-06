'use client';

import { Printer } from 'lucide-react';

export function PrintInvoiceButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 bg-acid px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider text-black hover:bg-white"
    >
      <Printer className="h-4 w-4" /> Print / Save PDF
    </button>
  );
}
