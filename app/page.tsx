'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import AppShell from '@/components/AppShell';
import { createClient } from '@/lib/supabase/client';

interface TaskRow {
  id: string;
  title: string;
  task_type: string;
  status: string;
  task_deadline: string | null;
  publishing_date: string | null;
  event_id: string | null;
  assignee_email: string | null;
  profiles?: { username?: string; full_name?: string } | null;
  events?: { name?: string } | null;
}

interface EventRow {
  id: string;
  name: string;
  default_footer: string;
}

export default function WorkspacePage() {
  const supabase = createClient();
  const [tab, setTab] = useState<'draft' | 'review' | 'approved' | 'archive'>('draft');
  const [events, setEvents] = useState<EventRow[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('all');
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [footerDraft, setFooterDraft] = useState('');

  useEffect(() => {
    const load = async () => {
      const { data: evData } = await supabase
        .from('events')
        .select('id, name, default_footer')
        .order('created_at', { ascending: false });
      if (evData) setEvents(evData);

      const { data: taskData } = await supabase
        .from('tasks')
        .select('id, title, task_type, status, task_deadline, publishing_date, event_id, assignee_email, profiles(username, full_name), events(name)')
        .order('created_at', { ascending: false });
      if (taskData) setTasks(taskData as unknown as TaskRow[]);
    };
    load();
  }, [supabase]);

  useEffect(() => {
    const ev = events.find((e) => e.id === selectedEventId);
    setFooterDraft(ev?.default_footer || '');
  }, [events, selectedEventId]);

  const saveEventFooter = async () => {
    if (selectedEventId === 'all') return;
    await supabase.from('events').update({ default_footer: footerDraft }).eq('id', selectedEventId);
    setEvents((prev) =>
      prev.map((e) => (e.id === selectedEventId ? { ...e, default_footer: footerDraft } : e))
    );
  };

  const daysLeft = (deadline: string | null) => {
    if (!deadline) return 'No deadline';
    const diff = Math.ceil((new Date(deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return diff >= 0 ? `${diff}d left` : `${Math.abs(diff)}d overdue`;
  };

  const filtered = tasks.filter((t) => {
    if (selectedEventId !== 'all' && t.event_id !== selectedEventId) return false;
    if (tab === 'draft') return t.status === 'draft';
    if (tab === 'review') return ['in_review', 'event_lead_approved', 'main_lead_approved'].includes(t.status);
    if (tab === 'approved') return t.status === 'exco_approved';
    return t.status === 'completed';
  });

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#00629B]">Editorial Workspace</h1>
            <p className="text-xs text-slate-500">Only events and tasks you are authorized to access appear here.</p>
          </div>
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="p-2 text-sm border rounded-lg bg-white"
          >
            <option value="all">All Accessible Events</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>{ev.name}</option>
            ))}
          </select>
        </div>

        {selectedEventId !== 'all' && (
          <div className="bg-white border border-blue-100 rounded-xl p-4 space-y-2">
            <label className="text-xs font-bold text-[#00629B]">Customizable Event Footer</label>
            <textarea
              rows={3}
              value={footerDraft}
              onChange={(e) => setFooterDraft(e.target.value)}
              className="w-full p-2 text-xs border rounded-lg font-mono"
            />
            <button
              type="button"
              onClick={saveEventFooter}
              className="px-3 py-1.5 text-xs bg-[#00629B] text-white rounded-lg"
            >
              Save Event Footer
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {(['draft', 'review', 'approved', 'archive'] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold capitalize ${
                tab === key ? 'bg-[#00629B] text-white' : 'bg-white border text-slate-700'
              }`}
            >
              {key === 'archive' ? 'Completed Archives' : key}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((t) => (
            <Link
              key={t.id}
              href={`/tasks/${t.id}`}
              className="block bg-white border border-blue-100 rounded-xl p-4 hover:border-[#00629B] transition shadow-sm space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] uppercase font-bold text-[#00629B]">{t.task_type}</span>
                <span className="text-[11px] px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-medium">
                  {daysLeft(t.task_deadline)}
                </span>
              </div>
              <h2 className="font-bold text-slate-900 text-sm">{t.title}</h2>
              <p className="text-xs text-slate-500">
                Assigned to: @{t.profiles?.username || t.assignee_email || 'unassigned'}
              </p>
              <div className="text-[11px] text-slate-400 flex justify-between pt-1 border-t">
                <span>Status: {t.status}</span>
                <span>Pub: {t.publishing_date || 'TBD'}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
