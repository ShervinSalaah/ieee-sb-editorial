'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function AnonymousTraitsForm() {
  const supabase = createClient();
  const [form, setForm] = useState({ target_member_name: '', committee: '', traits: '', extra_details: '' });
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await supabase.from('birthday_traits').insert(form);
    setDone(true);
  };

  if (done) return <div className="p-10 text-center text-[#00629B] font-bold">Submitted anonymously! Thank you.</div>;

  return (
    <form onSubmit={submit} className="max-w-lg mx-auto p-6 my-8 bg-white rounded-xl border space-y-4 shadow-sm">
      <h1 className="text-xl font-bold text-[#00629B]">Anonymous Birthday Traits Form</h1>
      <input required placeholder="Select / Enter Member Name" className="w-full p-2.5 border rounded-lg" onChange={(e) => setForm({ ...form, target_member_name: e.target.value })} />
      <input required placeholder="Committee" className="w-full p-2.5 border rounded-lg" onChange={(e) => setForm({ ...form, committee: e.target.value })} />
      <textarea required rows={3} placeholder="Traits & memorable moments..." className="w-full p-2.5 border rounded-lg" onChange={(e) => setForm({ ...form, traits: e.target.value })} />
      <textarea rows={2} placeholder="Extra details (optional)" className="w-full p-2.5 border rounded-lg" onChange={(e) => setForm({ ...form, extra_details: e.target.value })} />
      <button type="submit" className="w-full py-2.5 bg-[#00629B] text-white font-semibold rounded-lg">Submit Anonymously</button>
    </form>
  );
}
