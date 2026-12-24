'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  FileDown,
  FileText,
  Copy,
  Check,
  X,
  Plus,
  Save,
  Trash2,
  FolderOpen,
} from 'lucide-react';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  ImageRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  ShadingType,
} from 'docx';
import { saveAs } from 'file-saver';
import { createClient } from '@/lib/supabase/client';

interface ExcoMember {
  role: string;
  name: string;
  email: string;
  phone: string;
}

interface SavedLetter {
  id: string;
  heading: string;
  term: string;
  exco: ExcoMember[];
  recipient: string;
  letter_date: string;
  salutation: string;
  subject: string;
  body: string;
  closing: string;
  signatory: string;
  updated_at: string;
}

const DEFAULT_EXCO: ExcoMember[] = [
  { role: 'Branch Counselor', name: 'Prof. Buddhika Jayasekara', email: 'buddhika@ieee.org', phone: '+94 71 980 0077' },
  { role: 'Chairman', name: 'Chanuka Anjana', email: 'chanukaanjana01@gmail.com', phone: '+94 71 760 7248' },
  { role: 'Vice Chairman', name: 'Uthsara Manul', email: 'uthzaaawim@gmail.com', phone: '+94 70 312 6614' },
  { role: 'Secretary', name: 'Praveesha De Silva', email: 'praveeshadesilva@gmail.com', phone: '+94 76 286 4219' },
  { role: 'Assistant Secretary', name: 'Yasiru Nilupul', email: 'yasiru0254321@gmail.com', phone: '+94 77 438 8916' },
  { role: 'Treasurer', name: 'Oshadha Kandamby', email: 'kandambyoshadha@gmail.com', phone: '+94 76 190 1086' },
  { role: 'Webmaster', name: 'Ishan Hansaka', email: 'ishanhansakasilva@gmail.com', phone: '+94 77 543 7008' },
];

const LOCAL_STORAGE_KEY = 'ieee_sb_uom_saved_letters_v1';

async function fetchPublicImageBytes(path: string): Promise<Uint8Array | null> {
  try {
    const res = await fetch(path);
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    return new Uint8Array(buf);
  } catch {
    return null;
  }
}

export default function LettersPage() {
  const supabase = createClient();
  const letterRef = useRef<HTMLDivElement>(null);

  const [letters, setLetters] = useState<SavedLetter[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [heading, setHeading] = useState('DEIS Chapter Advisor Invitation');
  const [term, setTerm] = useState('Term 2025/26');
  const [exco, setExco] = useState<ExcoMember[]>(DEFAULT_EXCO);
  const [recipient, setRecipient] = useState(
    'Prof. Thushara Rathnayake,\nDepartment of Electrical Engineering,\nFaculty of Engineering,\nUniversity of Moratuwa.'
  );
  const [date, setDate] = useState('03/09/2026');
  const [salutation, setSalutation] = useState('Dear Madam,');
  const [subject, setSubject] = useState(
    'Invitation to Serve as Chapter Advisor - IEEE DEIS Chapter of IEEE Student Branch, University of Moratuwa'
  );
  const [body, setBody] = useState(
    'I am writing on behalf of the IEEE Student Branch of the University of Moratuwa to inform you that the IEEE Dielectrics and Electrical Insulation Society (DEIS) Chapter is currently seeking a Chapter Advisor.\n\nIn this regard, we would like to formally invite you to consider taking on the role of Chapter Advisor as we believe that your academic expertise and experience would be valuable in providing guidance and support to the Chapter in its technical and student-oriented activities.\n\nThank you for considering this invitation. We look forward to hearing from you.'
  );
  const [closing, setClosing] = useState('Yours sincerely,');
  const [signatory, setSignatory] = useState(
    'Mr. Chanuka Anjana,\nChairman,\nIEEE Student Branch,\nUniversity of Moratuwa.'
  );

  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingDocx, setExportingDocx] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    const loadLetters = async () => {
      try {
        const { data, error } = await supabase
          .from('letters')
          .select('*')
          .order('updated_at', { ascending: false });

        if (!error && data && data.length > 0) {
          setLetters(data as SavedLetter[]);
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
          return;
        }
      } catch {
        // Fallback to localStorage if table is not created yet
      }

      const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (raw) {
        try {
          setLetters(JSON.parse(raw));
        } catch {
          setLetters([]);
        }
      }
    };
    loadLetters();
  }, [supabase]);

  const persistLocal = (next: SavedLetter[]) => {
    setLetters(next);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));
  };

  const handleNewLetter = () => {
    setCurrentId(null);
    setHeading(`Untitled Letter ${letters.length + 1}`);
    setRecipient('');
    setSubject('');
    setBody('');
  };

  const handleLoadLetter = (item: SavedLetter) => {
    setCurrentId(item.id);
    setHeading(item.heading);
    setTerm(item.term);
    setExco(item.exco?.length ? item.exco : DEFAULT_EXCO);
    setRecipient(item.recipient);
    setDate(item.letter_date);
    setSalutation(item.salutation);
    setSubject(item.subject);
    setBody(item.body);
    setClosing(item.closing);
    setSignatory(item.signatory);
    setStatusMsg(`Opened "${item.heading}"`);
  };

  const handleSaveLetter = async () => {
    setSaving(true);
    setStatusMsg(null);
    const id = currentId ?? crypto.randomUUID();
    const record: SavedLetter = {
      id,
      heading: heading.trim() || subject.trim() || 'Untitled Letter',
      term,
      exco,
      recipient,
      letter_date: date,
      salutation,
      subject,
      body,
      closing,
      signatory,
      updated_at: new Date().toISOString(),
    };

    try {
      const { data: authData } = await supabase.auth.getUser();
      const payload = { ...record, user_id: authData.user?.id ?? null };
      const { error } = await supabase.from('letters').upsert(payload);
      if (error) throw error;
    } catch {
      // Keep local copy so edits are never lost
    }

    const exists = letters.some((l) => l.id === id);
    const next = exists
      ? letters.map((l) => (l.id === id ? record : l))
      : [record, ...letters];

    setCurrentId(id);
    persistLocal(next);
    setSaving(false);
    setStatusMsg(`Saved "${record.heading}"`);
  };

  const handleDeleteLetter = async (id: string) => {
    try {
      await supabase.from('letters').delete().eq('id', id);
    } catch {
      // Ignore remote error if using local fallback
    }
    const next = letters.filter((l) => l.id !== id);
    persistLocal(next);
    if (currentId === id) setCurrentId(null);
  };

  const handleCopy = async () => {
    const fullText = `${heading}\n\n${recipient}\n${date}\n\n${salutation}\n${subject}\n\n${body}\n\n${closing}\n\n${signatory}`;
    await navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const exportPdf = async () => {
    if (!letterRef.current) return;
    setExportingPdf(true);
    try {
      const dataUrl = await toPng(letterRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
      });
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });
      pdf.addImage(dataUrl, 'PNG', 0, 0, 210, 297);
      const safeName = (heading || subject || 'IEEE_Letter').replace(/[^a-zA-Z0-9_-]+/g, '_');
      pdf.save(`${safeName}.pdf`);
    } finally {
      setExportingPdf(false);
    }
  };

  const exportDocx = async () => {
    setExportingDocx(true);
    try {
      const [headerBytes, footerBytes] = await Promise.all([
        fetchPublicImageBytes('/ieee-sb-uom-header.png'),
        fetchPublicImageBytes('/ieee-letter-footer.png'),
      ]);

      const children: (Paragraph | Table)[] = [];

      if (headerBytes) {
        children.push(
          new Paragraph({
            spacing: { after: 160 },
            children: [
              new ImageRun({
                type: 'png',
                data: headerBytes,
                transformation: { width: 595, height: 86 },
              }),
            ],
          })
        );
      } else {
        children.push(
          new Paragraph({
            children: [
              new TextRun({
                text: 'University of Moratuwa — IEEE Student Branch',
                bold: true,
                size: 28,
                color: '00629B',
              }),
            ],
          })
        );
      }

      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              children: [
                new TableCell({
                  width: { size: 35, type: WidthType.PERCENTAGE },
                  shading: { type: ShadingType.SOLID, color: '7EC8F7' },
                  children: [
                    new Paragraph({
                      children: [new TextRun({ text: 'Executive Committee', bold: true, size: 26 })],
                    }),
                    new Paragraph({
                      children: [new TextRun({ text: term, bold: true, size: 24 })],
                    }),
                    new Paragraph({ text: '' }),
                    ...exco.flatMap((m) => [
                      new Paragraph({ children: [new TextRun({ text: m.role, bold: true, size: 18 })] }),
                      new Paragraph({ children: [new TextRun({ text: m.name, size: 18 })] }),
                      new Paragraph({ children: [new TextRun({ text: m.email, size: 16 })] }),
                      new Paragraph({ children: [new TextRun({ text: m.phone, size: 16 })] }),
                      new Paragraph({ text: '' }),
                    ]),
                  ],
                }),
                new TableCell({
                  width: { size: 65, type: WidthType.PERCENTAGE },
                  children: [
                    ...recipient.split('\n').map((line) => new Paragraph({ text: line })),
                    new Paragraph({ text: date }),
                    new Paragraph({ text: '' }),
                    new Paragraph({ text: salutation }),
                    new Paragraph({
                      children: [new TextRun({ text: subject, bold: true, underline: {} })],
                    }),
                    new Paragraph({ text: '' }),
                    ...body.split('\n').map((p) => new Paragraph({ text: p })),
                    new Paragraph({ text: '' }),
                    new Paragraph({ text: closing }),
                    new Paragraph({ text: '' }),
                    new Paragraph({ text: '..................................' }),
                    ...signatory.split('\n').map((line) => new Paragraph({ text: line })),
                  ],
                }),
              ],
            }),
          ],
        })
      );

      if (footerBytes) {
        children.push(
          new Paragraph({
            spacing: { before: 160 },
            children: [
              new ImageRun({
                type: 'png',
                data: footerBytes,
                transformation: { width: 595, height: 52 },
              }),
            ],
          })
        );
      }

      const doc = new Document({
        sections: [
          {
            properties: {
              page: {
                size: { width: 11906, height: 16838 }, // A4 (210mm x 297mm)
                margin: { top: 240, right: 240, bottom: 240, left: 240 },
              },
            },
            children,
          },
        ],
      });

      const blob = await Packer.toBlob(doc);
      const safeName = (heading || subject || 'IEEE_Letter').replace(/[^a-zA-Z0-9_-]+/g, '_');
      saveAs(blob, `${safeName}.docx`);
    } finally {
      setExportingDocx(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Top Toolbar */}
        <div className="flex flex-wrap gap-3 justify-between items-center">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-1 px-3 py-2 text-sm bg-white border border-slate-300 text-slate-900 rounded-lg hover:bg-slate-200 font-medium"
            >
              <X className="w-4 h-4" /> Close
            </Link>
            <input
              value={heading}
              onChange={(e) => setHeading(e.target.value)}
              aria-label="Letter Heading"
              placeholder="Letter Heading (saved like Canva)"
              className="px-3 py-2 text-sm font-semibold bg-white border border-slate-300 rounded-lg text-slate-900 min-w-[260px]"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleNewLetter}
              className="flex items-center gap-1.5 px-3 py-2 text-sm bg-white border border-slate-300 text-slate-900 rounded-lg hover:bg-slate-50"
            >
              <Plus className="w-4 h-4" /> New Letter
            </button>
            <button
              type="button"
              onClick={handleSaveLetter}
              disabled={saving}
              className="flex items-center gap-1.5 px-3 py-2 text-sm bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-60"
            >
              <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Letter'}
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-2 text-sm bg-white border border-slate-300 text-slate-900 rounded-lg hover:bg-slate-50"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied!' : 'Copy All'}
            </button>
            <button
              type="button"
              onClick={exportDocx}
              disabled={exportingDocx}
              className="flex items-center gap-1.5 px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60"
            >
              <FileText className="w-4 h-4" /> {exportingDocx ? 'Exporting...' : 'Export Word'}
            </button>
            <button
              type="button"
              onClick={exportPdf}
              disabled={exportingPdf}
              className="flex items-center gap-1.5 px-4 py-2 text-sm bg-[#00629B] text-white rounded-lg hover:bg-blue-800 disabled:opacity-60"
            >
              <FileDown className="w-4 h-4" /> {exportingPdf ? 'Generating PDF...' : 'Export PDF'}
            </button>
          </div>
        </div>

        {statusMsg && (
          <p className="text-xs text-[#00629B] bg-blue-50 border border-blue-200 px-3 py-2 rounded-lg">
            {statusMsg}
          </p>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Saved Letters Panel (Canva-style) */}
          <aside className="xl:col-span-3 bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-sm">
            <h2 className="text-sm font-bold text-[#00629B]">Saved Letters</h2>
            {letters.length === 0 ? (
              <p className="text-xs text-slate-500">No saved letters yet. Click Save Letter to store this one.</p>
            ) : (
              <div className="space-y-2 max-h-[700px] overflow-y-auto">
                {letters.map((item) => (
                  <div
                    key={item.id}
                    className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 ${
                      currentId === item.id ? 'border-[#00629B] bg-blue-50' : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleLoadLetter(item)}
                      className="flex items-center gap-2 text-left flex-1 min-w-0"
                    >
                      <FolderOpen className="w-4 h-4 text-[#00629B] shrink-0" />
                      <span className="text-xs font-semibold text-slate-900 truncate">
                        {item.heading}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteLetter(item.id)}
                      aria-label={`Delete ${item.heading}`}
                      className="p-1 text-slate-500 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </aside>

          {/* Exact A4 Preview (210mm x 297mm) */}
          <div className="xl:col-span-9 overflow-x-auto pb-8">
            <div
              ref={letterRef}
              className="mx-auto bg-white shadow-xl border border-slate-200 w-[210mm] min-h-[297mm] flex flex-col"
            >
              {/* Cropped Header Image */}
              <div className="w-full bg-white">
                <img
                  src="/ieee-sb-uom-header.png"
                  alt="IEEE SB UoM Letterhead Header"
                  className="w-full h-auto block"
                />
              </div>

              <div className="flex flex-1">
                {/* Left Blue Editable ExCo Sidebar */}
                <aside className="w-[35%] bg-[#7ec8f7] p-5 text-slate-950 space-y-4">
                  <div className="font-bold text-xl leading-tight">
                    Executive Committee
                    <input
                      value={term}
                      onChange={(e) => setTerm(e.target.value)}
                      aria-label="Executive Committee Term"
                      className="block w-full bg-transparent text-slate-950 font-bold outline-none mt-1"
                    />
                  </div>

                  {exco.map((m, idx) => (
                    <div key={idx} className="text-xs leading-snug space-y-0.5">
                      <input
                        value={m.role}
                        onChange={(e) => {
                          const next = [...exco];
                          next[idx] = { ...next[idx], role: e.target.value };
                          setExco(next);
                        }}
                        aria-label={`Role ${idx + 1}`}
                        className="font-bold w-full bg-transparent text-slate-950 outline-none"
                      />
                      <input
                        value={m.name}
                        onChange={(e) => {
                          const next = [...exco];
                          next[idx] = { ...next[idx], name: e.target.value };
                          setExco(next);
                        }}
                        aria-label={`Name ${idx + 1}`}
                        className="w-full bg-transparent text-slate-950 outline-none"
                      />
                      <input
                        value={m.email}
                        onChange={(e) => {
                          const next = [...exco];
                          next[idx] = { ...next[idx], email: e.target.value };
                          setExco(next);
                        }}
                        aria-label={`Email ${idx + 1}`}
                        className="w-full bg-transparent text-slate-900 outline-none"
                      />
                      <input
                        value={m.phone}
                        onChange={(e) => {
                          const next = [...exco];
                          next[idx] = { ...next[idx], phone: e.target.value };
                          setExco(next);
                        }}
                        aria-label={`Phone ${idx + 1}`}
                        className="w-full bg-transparent text-slate-900 outline-none"
                      />
                    </div>
                  ))}
                </aside>

                {/* Right Editable Letter Body */}
                <section className="w-[65%] p-8 text-sm text-slate-950 space-y-4 font-serif bg-white">
                  <textarea
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    rows={5}
                    aria-label="Recipient Address"
                    className="w-full bg-transparent text-slate-950 outline-none resize-none"
                  />
                  <input
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    aria-label="Letter Date"
                    className="w-full bg-transparent text-slate-950 outline-none"
                  />
                  <input
                    value={salutation}
                    onChange={(e) => setSalutation(e.target.value)}
                    aria-label="Salutation"
                    className="w-full bg-transparent text-slate-950 outline-none"
                  />
                  <input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    aria-label="Letter Subject"
                    className="w-full bg-transparent text-slate-950 font-bold underline text-center outline-none"
                  />
                  <textarea
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    rows={12}
                    aria-label="Letter Body"
                    className="w-full bg-transparent text-slate-950 outline-none resize-none leading-relaxed"
                  />
                  <input
                    value={closing}
                    onChange={(e) => setClosing(e.target.value)}
                    aria-label="Closing"
                    className="w-full bg-transparent text-slate-950 outline-none"
                  />
                  <div className="pt-6">
                    <p>..................................</p>
                    <textarea
                      value={signatory}
                      onChange={(e) => setSignatory(e.target.value)}
                      rows={4}
                      aria-label="Signatory"
                      className="w-full bg-transparent text-slate-950 outline-none resize-none"
                    />
                  </div>
                </section>
              </div>

              {/* Cropped Footer Image */}
              <div className="w-full bg-[#003366]">
                <img
                  src="/ieee-letter-footer.png"
                  alt="IEEE SB UoM Footer Banner"
                  className="w-full h-auto block"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
