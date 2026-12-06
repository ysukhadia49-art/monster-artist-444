'use client';

import React, { useState } from 'react';
import { Upload, CheckCircle2, MessageCircle, Sparkles } from 'lucide-react';
import type { StoreSettings } from '@/types/database';
import { buildWhatsAppUrl } from '@/lib/utils/format';

const CAN_DESIGNS = [
  'Monster Energy Black',
  'Monster Ultra White',
  'Coca-Cola Classic',
  'Red Bull Edition',
  'Custom / Other Beverage Can',
];

const LIGHTING_COLORS = [
  { name: 'Electric Blue', hex: '#087BFF' },
  { name: 'Acid Green', hex: '#B6FF00' },
  { name: 'Neon Pink', hex: '#FF1493' },
  { name: 'Crimson Red', hex: '#EF4444' },
  { name: 'Warm Studio White', hex: '#FDE68A' },
  { name: 'RGB Multi-Colour', hex: '#A855F7' },
];

const ARTWORK_STYLES = [
  'Precision Perforated Illumination',
  'Industrial Cutout Sculpture',
  'Wall-Mounted Display Frame',
  'Minimalist Desk Lamp',
];

export function CustomOrderBuilderClient({ settings }: { settings: StoreSettings }) {
  const [canDesign, setCanDesign] = useState(CAN_DESIGNS[0]);
  const [lightingColor, setLightingColor] = useState(LIGHTING_COLORS[0]);
  const [artworkStyle, setArtworkStyle] = useState(ARTWORK_STYLES[0]);
  const [customText, setCustomText] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [instructions, setInstructions] = useState('');
  const [referenceImageUrl, setReferenceImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submittedRequestNumber, setSubmittedRequestNumber] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload/custom-reference', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to upload reference image.');
      } else {
        setReferenceImageUrl(data.url);
      }
    } catch {
      setError('Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/custom-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          beverageCanDesign: canDesign,
          lightingColor: lightingColor.name,
          artworkStyle,
          customText,
          quantity,
          instructions,
          referenceImageUrl: referenceImageUrl || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to submit custom order request.');
      } else {
        setSubmittedRequestNumber(data.requestNumber);
      }
    } catch {
      setError('Network error submitting request.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappMessage = `Hi Monster Artist 444! I'd like a custom artwork quote:\n- Can: ${canDesign}\n- Lighting: ${lightingColor.name}\n- Style: ${artworkStyle}\n- Custom Text: ${customText || 'None'}\n- Qty: ${quantity}\n- Notes: ${instructions || 'None'}`;
  const whatsappUrl = buildWhatsAppUrl(settings.whatsapp_number, whatsappMessage);

  if (submittedRequestNumber) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="border border-acid/40 bg-[#141414] p-10 space-y-5">
          <CheckCircle2 className="mx-auto h-12 w-12 text-acid" />
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-acid">
            REQUEST RECEIVED
          </p>
          <h1 className="font-display text-3xl font-bold uppercase text-white">
            QUOTATION IN PROGRESS
          </h1>
          <p className="font-mono text-sm text-white">
            Request ID: <span className="text-acid">{submittedRequestNumber}</span>
          </p>
          <p className="text-sm text-muted leading-relaxed">
            Our studio will review your configuration and reference details and send you a
            manual quotation. If you have an account, you can track and accept your quote
            directly from your dashboard.
          </p>
          <div className="flex flex-wrap justify-center gap-4 pt-4">
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-acid px-6 py-3 font-mono text-xs font-bold uppercase tracking-widest text-black hover:bg-white"
              >
                <MessageCircle className="h-4 w-4" /> Discuss on WhatsApp
              </a>
            )}
            <button
              type="button"
              onClick={() => setSubmittedRequestNumber(null)}
              className="border border-white/20 px-6 py-3 font-mono text-xs uppercase tracking-widest text-white hover:border-white"
            >
              Submit Another Request
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-white/10 pb-8 mb-10">
        <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-acid">
          {'///'} BESPOKE COMMISSIONS
        </p>
        <h1 className="mt-2 font-display text-4xl font-bold uppercase tracking-tight text-white sm:text-5xl">
          YOUR CAN. YOUR VIBE.
        </h1>
        <p className="mt-3 max-w-2xl text-sm sm:text-base text-muted">
          Configure your custom illuminated beverage can artwork below and submit it for a
          manual studio quotation.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Configuration Form */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-8">
          {/* Step 1: Can Design */}
          <div className="border border-white/10 bg-[#141414] p-6 space-y-4">
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-acid">
              01. Beverage Can Design
            </h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {CAN_DESIGNS.map((design) => (
                <button
                  key={design}
                  type="button"
                  onClick={() => setCanDesign(design)}
                  className={`border px-4 py-3 text-left font-mono text-xs uppercase transition-colors ${
                    canDesign === design
                      ? 'border-acid bg-acid/10 text-acid'
                      : 'border-white/15 bg-[#080808] text-silver hover:border-white'
                  }`}
                >
                  {design}
                </button>
              ))}
            </div>
          </div>

          {/* Step 2: Lighting Colour */}
          <div className="border border-white/10 bg-[#141414] p-6 space-y-4">
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-acid">
              02. Lighting Colour
            </h2>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {LIGHTING_COLORS.map((color) => (
                <button
                  key={color.name}
                  type="button"
                  onClick={() => setLightingColor(color)}
                  className={`flex items-center gap-2.5 border px-3.5 py-3 font-mono text-xs uppercase transition-colors ${
                    lightingColor.name === color.name
                      ? 'border-acid bg-acid/10 text-white'
                      : 'border-white/15 bg-[#080808] text-silver hover:border-white'
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 shrink-0 border border-white/30"
                    style={{ backgroundColor: color.hex }}
                  />
                  <span className="truncate">{color.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Step 3: Artwork Style */}
          <div className="border border-white/10 bg-[#141414] p-6 space-y-4">
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-acid">
              03. Artwork Style &amp; Details
            </h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {ARTWORK_STYLES.map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => setArtworkStyle(style)}
                  className={`border px-4 py-3 text-left font-mono text-xs uppercase transition-colors ${
                    artworkStyle === style
                      ? 'border-acid bg-acid/10 text-acid'
                      : 'border-white/15 bg-[#080808] text-silver hover:border-white'
                  }`}
                >
                  {style}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="block font-mono text-[11px] uppercase tracking-wider text-silver mb-1.5">
                  Optional Custom Text / Initials
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  placeholder="e.g., 444 / Name / Tag"
                  className="w-full border border-white/15 bg-[#080808] px-3 py-2.5 text-sm text-white placeholder:text-muted focus:border-acid focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-silver mb-1.5">
                  Quantity
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                  className="w-full border border-white/15 bg-[#080808] px-3 py-2.5 font-mono text-sm text-white focus:border-acid focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-silver mb-1.5">
                Additional Instructions
              </label>
              <textarea
                rows={3}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Describe placement, pattern preferences, power setup, or gift notes..."
                className="w-full border border-white/15 bg-[#080808] px-3 py-2.5 text-sm text-white placeholder:text-muted focus:border-acid focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-silver mb-1.5">
                Reference Image Upload (Optional)
              </label>
              <label className="flex cursor-pointer items-center justify-center gap-2 border border-dashed border-white/25 bg-[#080808] p-4 font-mono text-xs uppercase text-silver hover:border-acid hover:text-acid transition-colors">
                <Upload className="h-4 w-4" />
                {uploading
                  ? 'Uploading...'
                  : referenceImageUrl
                  ? 'Reference Image Uploaded ✓'
                  : 'Upload JPG / PNG / WEBP (Max 5MB)'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Step 4: Contact Info */}
          <div className="border border-white/10 bg-[#141414] p-6 space-y-4">
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-acid">
              04. Your Contact Details
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Full Name *"
                className="border border-white/15 bg-[#080808] px-3 py-2.5 text-sm text-white placeholder:text-muted focus:border-acid focus:outline-none"
              />
              <input
                type="email"
                required
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="Email Address *"
                className="border border-white/15 bg-[#080808] px-3 py-2.5 text-sm text-white placeholder:text-muted focus:border-acid focus:outline-none"
              />
            </div>
            <input
              type="tel"
              required
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="Mobile / WhatsApp Number (10 digits) *"
              className="w-full border border-white/15 bg-[#080808] px-3 py-2.5 text-sm text-white placeholder:text-muted focus:border-acid focus:outline-none"
            />
          </div>

          {error && (
            <p className="border border-neon-pink/50 bg-neon-pink/10 px-4 py-3 font-mono text-xs text-neon-pink">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || uploading}
            className="flex w-full items-center justify-center gap-2 bg-acid py-4 font-mono text-xs font-bold uppercase tracking-[0.2em] text-black hover:bg-white transition-colors disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            {submitting ? 'Submitting Request...' : 'Request Studio Quotation'}
          </button>
        </form>

        {/* Live Configuration Summary & Conceptual Preview */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 border border-white/15 bg-[#141414] p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-white">
                Configuration Summary
              </span>
              <span className="border border-white/20 px-2 py-0.5 font-mono text-[10px] uppercase text-muted">
                Conceptual Preview
              </span>
            </div>

            {/* Conceptual Visual Indicator (Explicitly Labelled) */}
            <div className="relative flex h-56 flex-col items-center justify-center overflow-hidden border border-white/10 bg-[#080808] p-6 text-center">
              <div
                aria-hidden="true"
                className="h-28 w-16 border-2 transition-all duration-300 flex items-center justify-center"
                style={{
                  borderColor: lightingColor.hex,
                  boxShadow: `0 0 36px ${lightingColor.hex}55`,
                }}
              >
                <span
                  className="font-mono text-[10px] font-bold uppercase tracking-widest"
                  style={{ color: lightingColor.hex }}
                >
                  {customText ? customText.slice(0, 8) : '444'}
                </span>
              </div>
              <p className="mt-4 font-mono text-[10px] uppercase tracking-wider text-muted">
                CONCEPTUAL COLOUR &amp; TEXT DIAGRAM ONLY — FINAL HANDMADE PIECE MAY VARY
              </p>
            </div>

            <dl className="divide-y divide-white/10 text-xs">
              <div className="flex justify-between py-2.5">
                <dt className="font-mono uppercase text-muted">Can Design</dt>
                <dd className="text-right font-medium text-white">{canDesign}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="font-mono uppercase text-muted">Lighting</dt>
                <dd className="flex items-center gap-2 text-white">
                  <span
                    className="h-2.5 w-2.5 border border-white/30"
                    style={{ backgroundColor: lightingColor.hex }}
                  />
                  {lightingColor.name}
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="font-mono uppercase text-muted">Style</dt>
                <dd className="text-right font-medium text-white">{artworkStyle}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="font-mono uppercase text-muted">Custom Text</dt>
                <dd className="text-right font-medium text-white">
                  {customText || 'None'}
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="font-mono uppercase text-muted">Quantity</dt>
                <dd className="text-right font-mono text-white">{quantity}</dd>
              </div>
            </dl>

            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 border border-white/25 py-3 font-mono text-xs uppercase tracking-widest text-white hover:border-acid hover:text-acid transition-colors"
              >
                <MessageCircle className="h-4 w-4" /> Send Config on WhatsApp
              </a>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
