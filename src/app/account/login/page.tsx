'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '/account';

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured()) {
      setError('Supabase environment variables are not configured yet.');
      return;
    }

    setLoading(true);
    setError(null);
    setNotice(null);

    const supabase = createClient();

    if (mode === 'login') {
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (signInErr) {
        setError(signInErr.message);
        setLoading(false);
        return;
      }
      router.push(redirectTo);
      router.refresh();
    } else {
      const { error: signUpErr } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
        },
      });
      if (signUpErr) {
        setError(signUpErr.message);
        setLoading(false);
        return;
      }
      setNotice(
        'Account created! Check your email for confirmation (or sign in directly if email confirmation is disabled).'
      );
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="border border-white/15 bg-[#141414] p-8 space-y-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-acid">
            {'///'} CUSTOMER PORTAL
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold uppercase text-white">
            {mode === 'login' ? 'SIGN IN' : 'CREATE ACCOUNT'}
          </h1>
        </div>

        <div className="grid grid-cols-2 border border-white/15 bg-[#080808] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`py-2 font-mono text-xs uppercase tracking-wider ${
              mode === 'login' ? 'bg-acid text-black font-bold' : 'text-silver'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError(null);
            }}
            className={`py-2 font-mono text-xs uppercase tracking-wider ${
              mode === 'signup' ? 'bg-acid text-black font-bold' : 'text-silver'
            }`}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Full Name"
              className="w-full border border-white/15 bg-[#080808] px-3.5 py-3 text-sm text-white placeholder:text-muted focus:border-acid focus:outline-none"
            />
          )}

          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email Address"
            className="w-full border border-white/15 bg-[#080808] px-3.5 py-3 text-sm text-white placeholder:text-muted focus:border-acid focus:outline-none"
          />

          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (min 6 characters)"
            className="w-full border border-white/15 bg-[#080808] px-3.5 py-3 text-sm text-white placeholder:text-muted focus:border-acid focus:outline-none"
          />

          {error && (
            <p className="border border-neon-pink/40 bg-neon-pink/10 p-3 font-mono text-xs text-neon-pink">
              {error}
            </p>
          )}
          {notice && (
            <p className="border border-acid/40 bg-acid/10 p-3 font-mono text-xs text-acid">
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-acid py-3.5 font-mono text-xs font-bold uppercase tracking-[0.2em] text-black hover:bg-white disabled:opacity-50"
          >
            {loading
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : 'Create Account'}
          </button>
        </form>

        <div className="flex items-center justify-between border-t border-white/10 pt-4 font-mono text-xs">
          <Link href="/account/reset-password" className="text-muted hover:text-acid">
            Forgot password?
          </Link>
          <Link href="/shop" className="text-silver hover:text-white">
            Guest Shop →
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function AccountLoginPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center font-mono text-xs text-muted">Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}
