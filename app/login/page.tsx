'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === 'login') {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) throw signInError;
        router.push('/');
        router.refresh();
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({ email, password });
        if (signUpError) throw signUpError;

        if (data.user) {
          const cleanUsername =
            username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_') ||
            email.split('@')[0].replace(/[^a-z0-9_]/g, '_');

          await supabase.from('profiles').upsert({
            id: data.user.id,
            email,
            full_name: fullName.trim() || cleanUsername,
            username: cleanUsername,
            role: 'member',
            saved_footer_name: fullName.trim() || cleanUsername,
          });
        }
        router.push('/');
        router.refresh();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-white border border-blue-100 rounded-xl p-6 shadow-sm space-y-4"
      >
        <div className="text-center space-y-1">
          <h1 className="text-xl font-bold text-[#00629B]">IEEE SB UoM Editorial</h1>
          <p className="text-xs text-slate-500">
            {mode === 'login' ? 'Sign in to access your assigned events' : 'Create a member account'}
          </p>
        </div>

        {mode === 'signup' && (
          <>
            <input
              required
              placeholder="Full Name (e.g., Shervin Salaah)"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full p-2.5 border rounded-lg text-sm"
            />
            <input
              required
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full p-2.5 border rounded-lg text-sm"
            />
          </>
        )}

        <input
          required
          type="email"
          placeholder="IEEE / University Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full p-2.5 border rounded-lg text-sm"
        />
        <input
          required
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full p-2.5 border rounded-lg text-sm"
        />

        {error && <p className="text-xs text-red-600 bg-red-50 p-2 rounded">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 bg-[#00629B] text-white font-semibold rounded-lg text-sm hover:bg-blue-800 disabled:opacity-60"
        >
          {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
        </button>

        <button
          type="button"
          onClick={() => setMode((m) => (m === 'login' ? 'signup' : 'login'))}
          className="w-full text-xs text-[#00629B] hover:underline"
        >
          {mode === 'login' ? 'Need an account? Sign up' : 'Already have an account? Sign in'}
        </button>
      </form>
    </div>
  );
}
