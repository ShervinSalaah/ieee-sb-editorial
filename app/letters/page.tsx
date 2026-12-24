'use client';

import React, { useState } from 'react';
import { Printer, FileDown, Plus, Copy } from 'lucide-react';
import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType } from 'docx';
import { saveAs } from 'file-saver';

const DEFAULT_EXCO = [
  { role: 'Branch Counselor', name: 'Prof. Buddhika Jayasekara', email: 'buddhika@ieee.org', phone: '+94 71 980 0077' },
  { role: 'Chairman', name: 'Chanuka Anjana', email: 'chanukaanjana01@gmail.com', phone: '+94 71 760 7248' },
  { role: 'Vice Chairman', name: 'Uthsara Manul', email: 'uthzaaawim@gmail.com', phone: '+94 70 312 6614' },
  { role: 'Secretary', name: 'Praveesha De Silva', email: 'praveeshadesilva@gmail.com', phone: '+94 76 286 4219' },
  { role: 'Assistant Secretary', name: 'Yasiru Nilupul', email: 'yasiru0254321@gmail.com', phone: '+94 77 438 8916' },
  { role: 'Treasurer', name: 'Oshadha Kandamby', email: 'kandambyoshadha@gmail.com', phone: '+94 76 190 1086' },
  { role: 'Webmaster', name: 'Ishan Hansaka', email: 'ishanhansakasilva@gmail.com', phone: '+94 77 543 7008' },
];

export default function LetterBuilderPage() {
  const [term, setTerm] = useState('Term 2025/26');
  const [exco, setExco] = useState(DEFAULT_EXCO);
  const [recipient, setRecipient] = useState('Manager,\nBOC Bank - Katubedda branch,\nNo 605 Galle Road,\nKatubedda,\nMoratuwa.');
  const [date, setDate] = useState('24/12/2026');
  const [salutation, setSalutation] = useState('Dear Sir,');
  const [subject, setSubject] = useState('Authorization to Collect Society Cheque Book');
  const [body, setBody] = useState('I hereby authorize Ms. Yashini Gunasekara to request and collect the cheque book on behalf of the IEEE Student Branch, University of Moratuwa.\n\nYour support and assistance in this matter are highly appreciated.\nThank you.');
  const [closing, setClosing] = useState('Yours sincerely,');
  const [signatory, setSignatory] = useState('Prof. A.G.B.P Jayasekara\nBranch Counselor,\nIEEE Student Branch,\nUniversity of Moratuwa.');

  const exportDocx = async () => {
    const doc = new Document({
      sections: [
        {
          properties: {
            page: { size: { width: 11906, height: 16838 }, margin: { top: 400, right: 400, bottom: 400, left: 400 } }, // A4
          },
          children: [
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              rows: [
                new TableRow({
                  children: [
                    new TableCell({
                      width: { size: 35, type: WidthType.PERCENTAGE },
                      shading: { type: ShadingType.SOLID, color: '7DC4F7' },
                      children: [
                        new Paragraph({ children: [new TextRun({ text: 'Executive Committee', bold: true, size: 28 })] }),
                        new Paragraph({ children: [new TextRun({ text: term, bold: true, size: 26 })] }),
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
                        new Paragraph({ children: [new TextRun({ text: subject, bold: true, underline: {} })] }),
                        new Paragraph({ text: '' }),
                        ...body.split('\n').map((p) => new Paragraph({ text: p })),
                        new Paragraph({ text: '' }),
                        new Paragraph({ text: closing }),
                        new Paragraph({ text: '' }),
                        new Paragraph({ text: '..........................' }),
                        ...signatory.split('\n').map((line) => new Paragraph({ text: line })),
                      ],
                    }),
                  ],
                }),
              ],
            }),
          ],
        },
      ],
    });

    const blob = await Packer.toBlob(doc);
    saveAs(blob, `${subject.replace(/\s+/g, '_')}.docx`);
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap gap-3 justify-between items-center mb-6 print:hidden">
        <h1 className="text-2xl font-bold text-[#00629B]">Formal Letter Generator (210mm × 297mm)</h1>
        <div className="flex gap-2">
          <button
            onClick={() => navigator.clipboard.writeText(`${recipient}\n${date}\n\n${salutation}\n${subject}\n\n${body}\n\n${closing}\n\n${signatory}`)}
            className="flex items-center gap-1.5 px-3 py-2 text-sm bg-slate-100 rounded-lg"
          >
            <Copy className="w-4 h-4" /> Copy Text
          </button>
          <button onClick={exportDocx} className="flex items-center gap-1.5 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg">
            <FileDown className="w-4 h-4" /> Export Word (.docx)
          </button>
          <button onClick={() => window.print()} className="flex items-center gap-1.5 px-4 py-2 text-sm bg-[#00629B] text-white rounded-lg">
            <Printer className="w-4 h-4" /> Export PDF
          </button>
        </div>
      </div>

      {/* Exact A4 Preview (210mm x 297mm) */}
      <div className="mx-auto bg-white shadow-xl border w-[210mm] min-h-[297mm] flex flex-col print:shadow-none print:border-0">
        {/* Top Letterhead Header */}
        <div className="p-6 border-b-4 border-[#00629B] text-center">
          <h2 className="text-2xl font-bold text-[#00629B]">University of Moratuwa</h2>
          <p className="text-lg text-[#00629B]">IEEE Student Branch</p>
        </div>

        <div className="flex flex-1">
          {/* Left Blue Editable Sidebar */}
          <div className="w-[35%] bg-[#7ec8f7] p-5 text-black space-y-4">
            <div className="font-bold text-xl leading-tight">
              Executive Committee
              <input
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                className="block w-full bg-transparent font-bold outline-none mt-1"
              />
            </div>

            {exco.map((m, idx) => (
              <div key={idx} className="text-xs leading-snug">
                <input
                  value={m.role}
                  onChange={(e) => {
                    const copy = [...exco];
                    copy[idx].role = e.target.value;
                    setExco(copy);
                  }}
                  className="font-bold w-full bg-transparent outline-none"
                />
                <input
                  value={m.name}
                  onChange={(e) => {
                    const copy = [...exco];
                    copy[idx].name = e.target.value;
                    setExco(copy);
                  }}
                  className="w-full bg-transparent outline-none"
                />
                <input
                  value={m.email}
                  onChange={(e) => {
                    const copy = [...exco];
                    copy[idx].email = e.target.value;
                    setExco(copy);
                  }}
                  className="w-full bg-transparent outline-none"
                />
                <input
                  value={m.phone}
                  onChange={(e) => {
                    const copy = [...exco];
                    copy[idx].phone = e.target.value;
                    setExco(copy);
                  }}
                  className="w-full bg-transparent outline-none"
                />
              </div>
            ))}
          </div>

          {/* Right Letter Body */}
          <div className="w-[65%] p-8 text-sm space-y-4 font-serif">
            <textarea value={recipient} onChange={(e) => setRecipient(e.target.value)} rows={5} className="w-full outline-none resize-none" />
            <input value={date} onChange={(e) => setDate(e.target.value)} className="w-full outline-none" />
            <input value={salutation} onChange={(e) => setSalutation(e.target.value)} className="w-full outline-none" />
            <input value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full font-bold underline text-center outline-none" />
            <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={10} className="w-full outline-none resize-none leading-relaxed" />
            <input value={closing} onChange={(e) => setClosing(e.target.value)} className="w-full outline-none" />
            <div className="pt-8">
              <p>..................................</p>
              <textarea value={signatory} onChange={(e) => setSignatory(e.target.value)} rows={4} className="w-full outline-none resize-none" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
