'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import NotificationBell from './NotificationBell';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const supabase = createClient();
  const [userId, setUserId] = useState<string | null>(null);
  const [role, setRole] = useState<string>('');

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setUserId(user.id);
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();
      if (profile) setRole(profile.role);
    };
    init();
  }, [supabase]);

  const signOut = async () => {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 bg-white border-b border-blue-100 px-4 py-3">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-5">
            <Link href="/" className="font-bold text-[#00629B] text-base">
              IEEE SB UoM Editorial
            </Link>
            <nav className="flex flex-wrap gap-3 text-xs font-medium text-slate-600">
              <Link href="/" className="hover:text-[#00629B]">Workspace</Link>
              <Link href="/tracker" className="hover:text-[#00629B]">PR Tracker</Link>
              <Link href="/letters" className="hover:text-[#00629B]">Letters</Link>
              <Link href="/forms/member" className="hover:text-[#00629B]">Member Form</Link>
              <Link href="/forms/traits" className="hover:text-[#00629B]">Traits Form</Link>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {role && (
              <span className="text-[11px] uppercase px-2 py-0.5 rounded bg-blue-50 text-[#00629B] font-semibold">
                {role.replace('_', ' ')}
              </span>
            )}
            {userId && <NotificationBell userId={userId} />}
            <button
              type="button"
              onClick={signOut}
              className="flex items-center gap-1 text-xs text-slate-600 hover:text-red-600"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}
