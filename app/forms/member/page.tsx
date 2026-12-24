'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function MemberInfoForm() {
  const supabase = createClient();
  const [form, setForm] = useState({
    full_name: '', committee: '', faculty: '', department: '', batch: '', birth_date: ''
  });
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await supabase.from('member_directory').insert(form);
    // Automatically create a Birthday Task with countdown
    await supabase.from('tasks').insert({
      title: `Birthday Wish: ${form.full_name}`,
      task_type: 'birthday',
      task_deadline: form.birth_date,
      status: 'draft',
    });
    setDone(true);
  };

  if (done) return <div className="p-10 text-center text-[#00629B] font-bold">Thank you! Your details have been saved.</div>;

  return (
    <form onSubmit={submit} className="max-w-lg mx-auto p-6 my-8 bg-white rounded-xl border space-y-4 shadow-sm">
      <h1 className="text-xl font-bold text-[#00629B]">IEEE SB UoM — Member Information Form</h1>
      <input required placeholder="Full Name" className="w-full p-2.5 border rounded-lg" onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
      <input required placeholder="Committee" className="w-full p-2.5 border rounded-lg" onChange={(e) => setForm({ ...form, committee: e.target.value })} />
      <input required placeholder="Faculty" className="w-full p-2.5 border rounded-lg" onChange={(e) => setForm({ ...form, faculty: e.target.value })} />
      <input required placeholder="Department" className="w-full p-2.5 border rounded-lg" onChange={(e) => setForm({ ...form, department: e.target.value })} />
      <input required placeholder="Batch (e.g., 22)" className="w-full p-2.5 border rounded-lg" onChange={(e) => setForm({ ...form, batch: e.target.value })} />
      <div>
        <label className="text-xs text-gray-500">Birth Date</label>
        <input required type="date" className="w-full p-2.5 border rounded-lg" onChange={(e) => setForm({ ...form, birth_date: e.target.value })} />
      </div>
      <button type="submit" className="w-full py-2.5 bg-[#00629B] text-white font-semibold rounded-lg">Submit Details</button>
    </form>
  );
}
