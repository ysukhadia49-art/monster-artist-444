'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';

export default function ResetPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured()) {
      setError('Supabase is not configured.');
      return;
    }
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/account`,
    });
    if (err) {
      setError(err.message);
    } else {
      setSent(true);
    }
    setLoading(false);
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="border border-white/15 bg-[#141414] p-8 space-y-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-acid">
            {'///'} PASSWORD RECOVERY
          </p>
          <h1 className="mt-2 font-display text-2xl font-bold uppercase text-white">
            RESET PASSWORD
          </h1>
        </div>

        {sent ? (
          <div className="space-y-4">
            <p className="border border-acid/40 bg-acid/10 p-4 font-mono text-xs text-acid">
              Password reset link sent to {email}. Check your inbox.
            </p>
            <Link
              href="/account/login"
              className="block text-center font-mono text-xs uppercase text-white underline"
            >
              Back to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleReset} className="space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your registered email"
              className="w-full border border-white/15 bg-[#080808] px-3.5 py-3 text-sm text-white placeholder:text-muted focus:border-acid focus:outline-none"
            />
            {error && <p className="font-mono text-xs text-neon-pink">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-acid py-3.5 font-mono text-xs font-bold uppercase tracking-widest text-black hover:bg-white"
            >
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>
            <Link
              href="/account/login"
              className="block text-center font-mono text-xs text-muted hover:text-white"
            >
              ← Back to Sign In
            </Link>
          </form>
        )}
      </div>
    </div>
  );
}
