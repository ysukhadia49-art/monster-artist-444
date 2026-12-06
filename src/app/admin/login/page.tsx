'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Shield } from 'lucide-react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured()) {
      setError('Supabase is not configured.');
      return;
    }

    setLoading(true);
    setError(null);
    const supabase = createClient();

    const { data, error: authErr } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authErr || !data.user) {
      setError(authErr?.message || 'Authentication failed.');
      setLoading(false);
      return;
    }

    // Verify admin role
    const { data: roleRow } = await supabase
      .from('admin_roles')
      .select('role')
      .eq('user_id', data.user.id)
      .single();

    if (!roleRow) {
      await supabase.auth.signOut();
      setError('This account does not have administrator privileges.');
      setLoading(false);
      return;
    }

    router.push('/admin');
    router.refresh();
  };

  return (
    <div className="mx-auto max-w-md px-4 py-20">
      <div className="border border-white/15 bg-[#141414] p-8 space-y-6">
        <div className="flex items-center gap-3">
          <Shield className="h-6 w-6 text-acid" />
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-acid">
              RESTRICTED ACCESS
            </p>
            <h1 className="font-display text-2xl font-bold uppercase text-white">
              STUDIO ADMIN PORTAL
            </h1>
          </div>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Admin Email"
            className="w-full border border-white/15 bg-[#080808] px-3.5 py-3 text-sm text-white placeholder:text-muted focus:border-acid focus:outline-none"
          />
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full border border-white/15 bg-[#080808] px-3.5 py-3 text-sm text-white placeholder:text-muted focus:border-acid focus:outline-none"
          />

          {error && (
            <p className="border border-neon-pink/40 bg-neon-pink/10 p-3 font-mono text-xs text-neon-pink">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-acid py-3.5 font-mono text-xs font-bold uppercase tracking-[0.2em] text-black hover:bg-white disabled:opacity-50"
          >
            {loading ? 'Verifying...' : 'Sign In to Admin'}
          </button>
        </form>
      </div>
    </div>
  );
}
