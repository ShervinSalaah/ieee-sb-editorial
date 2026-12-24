'use client';

import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

interface NotificationRow {
  id: string;
  message: string;
  is_read: boolean;
  created_at: string;
  task_id: string | null;
}

export default function NotificationBell({ userId }: { userId: string }) {
  const supabase = createClient();
  const [items, setItems] = useState<NotificationRow[]>([]);
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;

    const load = async () => {
      const { data } = await supabase
        .from('notifications')
        .select('id, message, is_read, created_at, task_id')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(25);
      if (data) setItems(data);
    };
    load();

    const channel = supabase
      .channel(`notifications-${userId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        (payload) => {
          const row = payload.new as NotificationRow;
          setItems((prev) => [row, ...prev]);
          setToast(row.message);
          setTimeout(() => setToast(null), 5000);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, userId]);

  const unreadCount = items.filter((n) => !n.is_read).length;

  const markAllRead = async () => {
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', userId);
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative p-2 rounded-lg bg-blue-50 text-[#00629B] hover:bg-blue-100"
        aria-label="Notifications"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
            {unreadCount}
          </span>
        )}
      </button>

      {toast && (
        <div className="fixed bottom-4 right-4 z-50 bg-slate-900 text-white text-xs px-4 py-3 rounded-lg shadow-lg border border-blue-400/40 max-w-sm">
          {toast}
        </div>
      )}

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white border border-blue-100 rounded-xl shadow-xl z-40 p-3 space-y-2">
          <div className="flex items-center justify-between border-b pb-2">
            <span className="text-xs font-bold text-[#00629B]">Notifications</span>
            <button
              type="button"
              onClick={markAllRead}
              className="flex items-center gap-1 text-[11px] text-slate-600 hover:text-[#00629B]"
            >
              <CheckCheck className="w-3.5 h-3.5" /> Mark all read
            </button>
          </div>
          <div className="max-h-72 overflow-y-auto space-y-1.5">
            {items.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No notifications yet.</p>
            ) : (
              items.map((n) => (
                <div
                  key={n.id}
                  className={`p-2 rounded-lg text-xs ${n.is_read ? 'bg-slate-50 text-slate-600' : 'bg-blue-50 text-slate-900 font-medium'}`}
                >
                  <p>{n.message}</p>
                  <span className="text-[10px] text-slate-400">
                    {new Date(n.created_at).toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
