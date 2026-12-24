'use client';

import React, { Suspense, useEffect, useState, use } from 'react';
import AppShell from '@/components/AppShell';
import CaptionEditor from '@/components/CaptionEditor';
import { createClient } from '@/lib/supabase/client';


interface CommentRow {
  id: string;
  comment: string;
  created_at: string;
  profiles?: { full_name?: string; username?: string } | null;
}

interface VersionRow {
  id: string;
  version_number: number;
  content: string;
  flyer_content: string;
  created_at: string;
}

export default function TaskDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <AppShell>
      <Suspense fallback={<div className="p-10 text-center text-sm text-slate-500">Loading task...</div>}>
        <TaskDetailContent params={params} />
      </Suspense>
    </AppShell>
  );
}
  
  function TaskDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const supabase = createClient();

  const [task, setTask] = useState<any>(null);
  const [role, setRole] = useState<'main_lead' | 'event_lead' | 'member' | 'exco'>('member');
  const [memberFooterName, setMemberFooterName] = useState('');
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [newComment, setNewComment] = useState('');
  const [versions, setVersions] = useState<VersionRow[]>([]);

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role, full_name, saved_footer_name')
          .eq('id', user.id)
          .single();
        if (profile) {
          setRole(profile.role);
          setMemberFooterName(profile.saved_footer_name || profile.full_name || '');
        }
      }

      const { data: taskData } = await supabase
        .from('tasks')
        .select('*, events(name, default_footer)')
        .eq('id', id)
        .single();
      setTask(taskData);

      const { data: commentData } = await supabase
        .from('task_comments')
        .select('id, comment, created_at, profiles(full_name, username)')
        .eq('task_id', id)
        .order('created_at', { ascending: true });
      if (commentData) setComments(commentData as unknown as CommentRow[]);

      const { data: verData } = await supabase
        .from('task_versions')
        .select('id, version_number, content, flyer_content, created_at')
        .eq('task_id', id)
        .order('version_number', { ascending: false });
      if (verData) setVersions(verData);
    };
    load();
  }, [id, supabase]);

  const handleSave = async (caption: string, flyer: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    const nextVersion = (versions[0]?.version_number || 0) + 1;

    await supabase
      .from('tasks')
      .update({ caption_content: caption, flyer_content: flyer, updated_at: new Date().toISOString() })
      .eq('id', id);

    const { data: insertedVer } = await supabase
      .from('task_versions')
      .insert({
        task_id: id,
        content: caption,
        flyer_content: flyer,
        saved_by: user?.id ?? null,
        version_number: nextVersion,
      })
      .select()
      .single();

    if (insertedVer) setVersions((prev) => [insertedVer, ...prev]);
    setTask((prev: any) => ({ ...prev, caption_content: caption, flyer_content: flyer }));
  };

  const handleStatusChange = async (newStatus: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    const updates: Record<string, unknown> = { status: newStatus };

    if (newStatus === 'event_lead_approved') {
      updates.event_lead_approved_by = user?.id;
      updates.event_lead_approved_at = new Date().toISOString();
    } else if (newStatus === 'main_lead_approved') {
      updates.main_lead_approved_by = user?.id;
      updates.main_lead_approved_at = new Date().toISOString();
    } else if (newStatus === 'exco_approved') {
      updates.exco_approved_by = user?.id;
      updates.exco_approved_at = new Date().toISOString();
    }

    await supabase.from('tasks').update(updates).eq('id', id);
    setTask((prev: any) => ({ ...prev, ...updates }));

    if (task?.assignee_id) {
      await supabase.from('notifications').insert({
        user_id: task.assignee_id,
        task_id: id,
        message: `Task "${task.title}" moved to ${newStatus.replaceAll('_', ' ')}.`,
      });
    }
  };

  const addComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data } = await supabase
      .from('task_comments')
      .insert({ task_id: id, user_id: user.id, comment: newComment.trim() })
      .select('id, comment, created_at, profiles(full_name, username)')
      .single();

    if (data) setComments((prev) => [...prev, data as unknown as CommentRow]);
    setNewComment('');
  };

  const restoreVersion = async (v: VersionRow) => {
    await handleSave(v.content, v.flyer_content);
  };

  if (!task) {
    return (
      <AppShell>
        <div className="p-10 text-center text-sm text-slate-500">Loading task...</div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto p-6 space-y-8">
        <CaptionEditor
          key={`${task.id}-${task.caption_content?.length ?? 0}`}
          task={task}
          eventFooter={task.events?.default_footer || '-Inspired by PASSION to Transform beyond EXCELLENCE-\n#IEEESBUOM\n#TERM2526'}
          memberFooterName={memberFooterName}
          userRole={role}
          onSave={handleSave}
          onStatusChange={handleStatusChange}
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Comments */}
          <div className="bg-white border border-blue-100 rounded-xl p-5 space-y-4">
            <h3 className="font-bold text-[#00629B] text-sm">Review Comments</h3>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {comments.map((c) => (
                <div key={c.id} className="p-2.5 bg-slate-50 rounded-lg text-xs">
                  <p className="font-semibold text-slate-800">
                    {c.profiles?.full_name || c.profiles?.username || 'Reviewer'}
                  </p>
                  <p className="text-slate-700 mt-0.5">{c.comment}</p>
                </div>
              ))}
            </div>
            <form onSubmit={addComment} className="flex gap-2">
              <input
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Write review feedback..."
                className="flex-1 p-2 text-xs border rounded-lg"
              />
              <button type="submit" className="px-3 py-2 text-xs bg-[#00629B] text-white rounded-lg">
                Post
              </button>
            </form>
          </div>

          {/* Version History */}
          <div className="bg-white border border-blue-100 rounded-xl p-5 space-y-3">
            <h3 className="font-bold text-[#00629B] text-sm">Version History</h3>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {versions.map((v) => (
                <div key={v.id} className="flex items-center justify-between gap-3 p-2.5 bg-slate-50 rounded-lg text-xs">
                  <div>
                    <p className="font-semibold text-slate-800">Version #{v.version_number}</p>
                    <p className="text-[11px] text-slate-400">{new Date(v.created_at).toLocaleString()}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => restoreVersion(v)}
                    className="px-2.5 py-1 bg-blue-50 text-[#00629B] rounded hover:bg-blue-100 font-medium"
                  >
                    Restore
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
