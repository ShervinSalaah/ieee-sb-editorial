'use client';

import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { Upload, Plus } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export default function PRTrackerPage() {
  const supabase = createClient();
  const [rows, setRows] = useState<any[]>([]);
  const [importing, setImporting] = useState(false);

  // Handles uploading an exported Google Sheet (.xlsx or .csv) and auto-creating tasks
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);

    const data = await file.arrayBuffer();
    const workbook = XLSX.read(data);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const jsonRows: any[] = XLSX.utils.sheet_to_json(sheet);

    const formattedTasks = jsonRows.map((r) => ({
      title: r['Title'] || r['Flyer Title'] || r['Content'] || 'Untitled PR Task',
      flyer_content: r['Flyer Content'] || r['On Design Text'] || '',
      flyer_deadline: r['Flyer Deadline'] || null,
      task_deadline: r['Caption Deadline'] || r['Deadline'] || null,
      publishing_date: r['Publishing Date'] || null,
      assignee_email: r['Editorial Assignee'] || r['Email'] || null,
      task_type: 'caption',
      status: 'draft',
    }));

    const { data: inserted, error } = await supabase.from('tasks').insert(formattedTasks).select();
    if (!error && inserted) {
      setRows((prev) => [...inserted, ...prev]);
    }
    setImporting(false);
  };

  const daysLeft = (deadline: string | null) => {
    if (!deadline) return 'No deadline';
    const diff = Math.ceil((new Date(deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return diff >= 0 ? `${diff} days left` : `${Math.abs(diff)}d overdue`;
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <h1 className="text-2xl font-bold text-[#00629B]">Main PR Tracker</h1>
        <label className="cursor-pointer flex items-center gap-2 px-4 py-2 bg-[#00629B] text-white rounded-lg text-sm hover:bg-blue-800">
          <Upload className="w-4 h-4" />
          {importing ? 'Importing...' : 'Upload Google Sheet (.xlsx / .csv)'}
          <input type="file" accept=".xlsx,.csv" onChange={handleFileUpload} className="hidden" />
        </label>
      </div>

      <div className="overflow-x-auto bg-white rounded-xl border shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="bg-blue-50 text-[#00629B]">
            <tr>
              <th className="p-3">Title</th>
              <th className="p-3">Assignee (Email)</th>
              <th className="p-3">Task Deadline</th>
              <th className="p-3">Publishing Date</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((r, i) => (
              <tr key={i}>
                <td className="p-3 font-medium">{r.title}</td>
                <td className="p-3">{r.assignee_email || 'Unassigned'}</td>
                <td className="p-3">
                  <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 text-xs font-medium">
                    {daysLeft(r.task_deadline)}
                  </span>
                </td>
                <td className="p-3">{r.publishing_date || '-'}</td>
                <td className="p-3 uppercase text-xs font-bold text-[#00629B]">{r.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
