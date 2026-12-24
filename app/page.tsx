'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, X } from 'lucide-react';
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

interface ProfileRow {
  id: string;
  full_name: string;
  email: string;
  role: string;
}

export default function WorkspacePage() {
  const supabase = createClient();
  const [tab, setTab] = useState<'draft' | 'review' | 'approved' | 'archive'>('draft');
  const [role, setRole] = useState<string>('member');
  const [events, setEvents] = useState<EventRow[]>([]);
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('all');
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [footerDraft, setFooterDraft] = useState('');

  // Modals
  const [showEventModal, setShowEventModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);

  // New Event form state
  const [newEventName, setNewEventName] = useState('');
  const [newEventDesc, setNewEventDesc] = useState('');
  const [newEventFooter, setNewEventFooter] = useState(
    '-Inspired by PASSION to Transform beyond EXCELLENCE-\n#IEEESBUOM\n#TERM2526'
  );

  // New Task form state
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskType, setNewTaskType] = useState('caption');
  const [newTaskEventId, setNewTaskEventId] = useState('');
  const [newTaskAssigneeId, setNewTaskAssigneeId] = useState('');
  const [newTaskDeadline, setNewTaskDeadline] = useState('');
  const [newTaskPubDate, setNewTaskPubDate] = useState('');

  const loadData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: me } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();
      if (me) setRole(me.role);
    }

    const { data: evData } = await supabase
      .from('events')
      .select('id, name, default_footer')
      .order('created_at', { ascending: false });
    if (evData) setEvents(evData);

    const { data: profData } = await supabase
      .from('profiles')
      .select('id, full_name, email, role')
      .order('full_name', { ascending: true });
    if (profData) setProfiles(profData);

    const { data: taskData } = await supabase
      .from('tasks')
      .select('id, title, task_type, status, task_deadline, publishing_date, event_id, assignee_email, profiles(username, full_name), events(name)')
      .order('created_at', { ascending: false });
    if (taskData) setTasks(taskData as unknown as TaskRow[]);
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const ev = events.find((e) => e.id === selectedEventId);
    setFooterDraft(ev?.default_footer || '');
  }, [events, selectedEventId]);

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data: { user } } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from('events')
      .insert({
        name: newEventName.trim(),
        description: newEventDesc.trim(),
        default_footer: newEventFooter.trim(),
        created_by: user?.id ?? null,
      })
      .select('id, name, default_footer')
      .single();

    if (!error && data) {
      setEvents((prev) => [data, ...prev]);
      setNewEventName('');
      setNewEventDesc('');
      setShowEventModal(false);
    } else if (error) {
      alert(error.message);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const assignee = profiles.find((p) => p.id === newTaskAssigneeId);

    const { error } = await supabase.from('tasks').insert({
      title: newTaskTitle.trim(),
      task_type: newTaskType,
      event_id: newTaskEventId || null,
      assignee_id: newTaskAssigneeId || null,
      assignee_email: assignee?.email || null,
      task_deadline: newTaskDeadline || null,
      publishing_date: newTaskPubDate || null,
      status: 'draft',
    });

    if (!error) {
      setNewTaskTitle('');
      setNewTaskDeadline('');
      setNewTaskPubDate('');
      setShowTaskModal(false);
      await loadData();
    } else {
      alert(error.message);
    }
  };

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

  const isLead = role === 'main_lead' || role === 'event_lead' || role === 'exco';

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
            <p className="text-xs text-slate-600">Only events and tasks you are authorized to access appear here.</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isLead && (
              <>
                <button
                  type="button"
                  onClick={() => setShowEventModal(true)}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#00629B] text-white rounded-lg hover:bg-blue-800"
                >
                  <Plus className="w-4 h-4" /> New Event
                </button>
                <button
                  type="button"
                  onClick={() => setShowTaskModal(true)}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  <Plus className="w-4 h-4" /> Assign Task
                </button>
              </>
            )}

            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="p-2 text-sm text-slate-900 border border-slate-300 rounded-lg bg-white"
            >
              <option value="all">All Accessible Events</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>{ev.name}</option>
              ))}
            </select>
          </div>
        </div>

        {selectedEventId !== 'all' && (
          <div className="bg-white border border-blue-100 rounded-xl p-4 space-y-2">
            <label className="text-xs font-bold text-[#00629B]">Customizable Event Footer</label>
            <textarea
              rows={3}
              value={footerDraft}
              onChange={(e) => setFooterDraft(e.target.value)}
              className="w-full p-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-lg font-mono"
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
                tab === key ? 'bg-[#00629B] text-white' : 'bg-white border border-slate-300 text-slate-800'
              }`}
            >
              {key === 'archive' ? 'Completed Archives' : key}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-300 rounded-xl p-10 text-center text-sm text-slate-600">
            No tasks in this section yet.{isLead ? ' Click "New Event" or "Assign Task" above to get started.' : ''}
          </div>
        ) : (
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
                <p className="text-xs text-slate-600">
                  Assigned to: @{t.profiles?.username || t.assignee_email || 'unassigned'}
                </p>
                <div className="text-[11px] text-slate-500 flex justify-between pt-1 border-t">
                  <span>Status: {t.status}</span>
                  <span>Pub: {t.publishing_date || 'TBD'}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* NEW EVENT MODAL */}
      {showEventModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={handleCreateEvent} className="bg-white rounded-xl p-5 w-full max-w-md space-y-3 shadow-xl">
            <div className="flex justify-between items-center border-b pb-2">
              <h2 className="font-bold text-[#00629B]">Create New Event</h2>
              <button type="button" onClick={() => setShowEventModal(false)} className="p-1 text-slate-600 hover:text-black">
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              required
              placeholder="Event Name (e.g., MoraXtreme 11.0)"
              value={newEventName}
              onChange={(e) => setNewEventName(e.target.value)}
              className="w-full p-2 text-sm text-slate-900 border border-slate-300 rounded-lg"
            />
            <textarea
              rows={2}
              placeholder="Short description (optional)"
              value={newEventDesc}
              onChange={(e) => setNewEventDesc(e.target.value)}
              className="w-full p-2 text-sm text-slate-900 border border-slate-300 rounded-lg"
            />
            <textarea
              rows={3}
              placeholder="Default event footer & hashtags"
              value={newEventFooter}
              onChange={(e) => setNewEventFooter(e.target.value)}
              className="w-full p-2 text-xs text-slate-900 border border-slate-300 rounded-lg font-mono"
            />
            <button type="submit" className="w-full py-2 bg-[#00629B] text-white text-sm font-semibold rounded-lg">
              Create Event
            </button>
          </form>
        </div>
      )}

      {/* ASSIGN TASK MODAL */}
      {showTaskModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={handleCreateTask} className="bg-white rounded-xl p-5 w-full max-w-md space-y-3 shadow-xl">
            <div className="flex justify-between items-center border-b pb-2">
              <h2 className="font-bold text-[#00629B]">Assign New Task</h2>
              <button type="button" onClick={() => setShowTaskModal(false)} className="p-1 text-slate-600 hover:text-black">
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              required
              placeholder="Task Title (e.g., Registration Open Flyer)"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              className="w-full p-2 text-sm text-slate-900 border border-slate-300 rounded-lg"
            />
            <select
              value={newTaskType}
              onChange={(e) => setNewTaskType(e.target.value)}
              className="w-full p-2 text-sm text-slate-900 border border-slate-300 rounded-lg"
            >
              <option value="caption">Caption</option>
              <option value="flyer">Flyer Content</option>
              <option value="birthday">Birthday Wish</option>
              <option value="special_day">Special Day Flyer</option>
              <option value="letter">Formal Letter</option>
            </select>
            <select
              value={newTaskEventId}
              onChange={(e) => setNewTaskEventId(e.target.value)}
              className="w-full p-2 text-sm text-slate-900 border border-slate-300 rounded-lg"
            >
              <option value="">No Specific Event (General / Branch)</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>{ev.name}</option>
              ))}
            </select>
            <select
              value={newTaskAssigneeId}
              onChange={(e) => setNewTaskAssigneeId(e.target.value)}
              className="w-full p-2 text-sm text-slate-900 border border-slate-300 rounded-lg"
            >
              <option value="">Select Member Assignee</option>
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>{p.full_name} ({p.email})</option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-slate-600">Task Deadline</label>
                <input
                  type="date"
                  value={newTaskDeadline}
                  onChange={(e) => setNewTaskDeadline(e.target.value)}
                  className="w-full p-2 text-xs text-slate-900 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600">Publishing Date</label>
                <input
                  type="date"
                  value={newTaskPubDate}
                  onChange={(e) => setNewTaskPubDate(e.target.value)}
                  className="w-full p-2 text-xs text-slate-900 border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <button type="submit" className="w-full py-2 bg-[#00629B] text-white text-sm font-semibold rounded-lg">
              Create & Assign Task
            </button>
          </form>
        </div>
      )}
    </AppShell>
  );
}
