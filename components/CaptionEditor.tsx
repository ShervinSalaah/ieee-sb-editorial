'use client';

import React, { useState, useRef } from 'react';
import dynamic from 'next/dynamic';
import {
  Bold, Italic, Strikethrough, Copy, Check, Smile,
  Send, CheckCircle2, FilePlus2
} from 'lucide-react';
import { applyUnicodeFormatting, FormatMode } from '@/lib/unicode';
import { runCaptionSelfCheck, runFlyerSelfCheck } from '@/lib/captionLinter';

const EmojiPicker = dynamic(() => import('emoji-picker-react'), { ssr: false });

interface TaskEvent {
  name?: string;
}

interface EditorTask {
  title: string;
  caption_content?: string | null;
  flyer_content?: string | null;
  status: string;
  events?: TaskEvent | null;
}

interface Props {
  task: EditorTask;
  eventFooter: string;
  memberFooterName: string;
  userRole: 'main_lead' | 'event_lead' | 'member' | 'exco';
  onSave: (caption: string, flyer: string) => Promise<void>;
  onStatusChange: (newStatus: string) => Promise<void>;
}

export default function CaptionEditor({
  task, eventFooter, memberFooterName, userRole, onSave, onStatusChange
}: Props) {
  const [caption, setCaption] = useState(task.caption_content || '');
  const [flyer, setFlyer] = useState(task.flyer_content || '');
  const [mode, setMode] = useState<FormatMode>({ bold: false, italic: false, strike: false });
  const [showEmoji, setShowEmoji] = useState(false);
  const [copied, setCopied] = useState(false);
  const [waWithImage, setWaWithImage] = useState(true);
  const [waExpanded, setWaExpanded] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const captionTests = runCaptionSelfCheck(caption, task.events?.name);
  const passedCount = captionTests.filter((t) => t.passed).length;
  const flyerTests = runFlyerSelfCheck(flyer);

  // Intercept typing so mobile/desktop users type directly in Bold/Italic/Strike
  const handleBeforeInput = (e: React.FormEvent<HTMLTextAreaElement>) => {
    const ne = e.nativeEvent as InputEvent;
    const el = textareaRef.current;
    if (!el) return;

    if (ne.inputType === 'insertText' && ne.data && (mode.bold || mode.italic || mode.strike)) {
      e.preventDefault();
      const start = el.selectionStart ?? caption.length;
      const end = el.selectionEnd ?? caption.length;
      const formatted = applyUnicodeFormatting(ne.data, mode);
      const next = caption.slice(0, start) + formatted + caption.slice(end);
      setCaption(next);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + formatted.length;
        }
      });
    }
  };

  // Desktop Ctrl+B / Ctrl+I / Ctrl+Shift+X shortcuts
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
      e.preventDefault();
      setMode((m) => ({ ...m, bold: !m.bold }));
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') {
      e.preventDefault();
      setMode((m) => ({ ...m, italic: !m.italic }));
    } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'x') {
      e.preventDefault();
      setMode((m) => ({ ...m, strike: !m.strike }));
    }
  };

  const handleAddFooter = () => {
    const block = `\n\nCaption by: ${memberFooterName || 'Your Name'}\nDesign by: \n\n${eventFooter}`;
    setCaption((prev) => prev.trimEnd() + block);
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(caption);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // WhatsApp truncation limit (~700 chars without image, ~250 chars with image preview)
  const truncateLimit = waWithImage ? 250 : 700;
  const shouldTruncate = caption.length > truncateLimit && !waExpanded;
  const displayedWaText = shouldTruncate ? caption.slice(0, truncateLimit) + '...' : caption;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* LEFT: EDITOR */}
      <div className="lg:col-span-7 space-y-4 bg-white p-5 rounded-xl border border-blue-100 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
          <h2 className="font-bold text-[#00629B] text-lg">{task.title}</h2>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-blue-50 text-[#00629B] rounded-lg hover:bg-blue-100"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied!' : 'Copy Caption'}
            </button>
            <button
              type="button"
              onClick={() => onSave(caption, flyer)}
              className="px-3 py-1.5 text-sm bg-[#00629B] text-white rounded-lg hover:bg-blue-800"
            >
              Save Draft
            </button>
          </div>
        </div>

        {/* Approval Chain Badges */}
        <div className="flex flex-wrap gap-2 text-xs">
          {task.status === 'event_lead_approved' && (
            <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 font-semibold">
              Reviewed by Editorial Lead of {task.events?.name}
            </span>
          )}
          {task.status === 'main_lead_approved' && (
            <span className="px-2.5 py-1 rounded-full bg-blue-100 text-[#00629B] font-semibold">
              Checked by Main Editorial Lead
            </span>
          )}
          {task.status === 'exco_approved' && (
            <span className="px-2.5 py-1 rounded-full bg-green-100 text-green-800 font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Full Chain Approved — Ready for Publishing
            </span>
          )}
        </div>

        {/* Flyer On-Design Text */}
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">
            Flyer Content (On-Design Text — Max 3 lines)
          </label>
          <textarea
            rows={3}
            value={flyer}
            onChange={(e) => setFlyer(e.target.value)}
            placeholder={'Line 1: Headline (≤3 words)\nLine 2: Date, Venue, Speaker\nLine 3: CTA (Register Now)'}
            className="w-full p-2.5 text-sm border rounded-lg focus:ring-2 focus:ring-[#00629B] outline-none"
          />
          <div className="flex flex-wrap gap-2 mt-1">
            {flyerTests.map((t) => (
              <span key={t.id} className={`text-[11px] px-2 py-0.5 rounded ${t.passed ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>
                {t.passed ? '✓' : '✗'} {t.label}
              </span>
            ))}
          </div>
        </div>

        {/* Mobile & Desktop Formatting Toolbar */}
        <div className="relative flex flex-wrap items-center gap-1.5 bg-slate-50 p-2 rounded-lg border">
          <button
            type="button"
            onClick={() => setMode((m) => ({ ...m, bold: !m.bold }))}
            className={`p-2 rounded ${mode.bold ? 'bg-[#00629B] text-white' : 'hover:bg-slate-200'}`}
            title="Bold (Ctrl+B)"
          >
            <Bold className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setMode((m) => ({ ...m, italic: !m.italic }))}
            className={`p-2 rounded ${mode.italic ? 'bg-[#00629B] text-white' : 'hover:bg-slate-200'}`}
            title="Italic (Ctrl+I)"
          >
            <Italic className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setMode((m) => ({ ...m, strike: !m.strike }))}
            className={`p-2 rounded ${mode.strike ? 'bg-[#00629B] text-white' : 'hover:bg-slate-200'}`}
            title="Strikethrough (Ctrl+Shift+X)"
          >
            <Strikethrough className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowEmoji((s) => !s)}
            className="p-2 rounded hover:bg-slate-200"
            title="Emoji Picker"
          >
            <Smile className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleAddFooter}
            className="ml-auto flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-blue-100 text-[#00629B] rounded-lg hover:bg-blue-200"
          >
            <FilePlus2 className="w-3.5 h-3.5" /> Add Footer
          </button>

          {showEmoji && (
            <div className="absolute top-12 left-0 z-30 shadow-xl">
              <EmojiPicker
                onEmojiClick={(emojiData) => {
                  setCaption((prev) => prev + emojiData.emoji);
                  setShowEmoji(false);
                }}
              />
            </div>
          )}
        </div>

        {/* Caption Textarea */}
        <textarea
          ref={textareaRef}
          rows={11}
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          onBeforeInput={handleBeforeInput}
          onKeyDown={handleKeyDown}
          placeholder="Tap B / I / S above (or Ctrl+B / Ctrl+I) to type directly in Unicode formatting..."
          className="w-full p-3 text-sm border rounded-lg focus:ring-2 focus:ring-[#00629B] outline-none font-sans leading-relaxed"
        />

        {/* Workflow Action Buttons */}
        <div className="flex flex-wrap gap-2 pt-2">
          {userRole === 'member' && (
            <button
              type="button"
              onClick={() => onStatusChange('in_review')}
              className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-[#00629B] text-white rounded-lg"
            >
              <Send className="w-4 h-4" /> Submit for Review
            </button>
          )}
          {userRole === 'event_lead' && (
            <button
              type="button"
              onClick={() => onStatusChange('event_lead_approved')}
              className="px-4 py-2 text-sm font-medium bg-amber-600 text-white rounded-lg"
            >
              Approve (Event Editorial Lead)
            </button>
          )}
          {userRole === 'main_lead' && (
            <button
              type="button"
              onClick={() => onStatusChange('main_lead_approved')}
              className="px-4 py-2 text-sm font-medium bg-blue-700 text-white rounded-lg"
            >
              Approve (Main Editorial Lead)
            </button>
          )}
          {userRole === 'exco' && (
            <button
              type="button"
              onClick={() => onStatusChange('exco_approved')}
              className="px-4 py-2 text-sm font-medium bg-green-600 text-white rounded-lg"
            >
              Final Approve (ExCo — Ready for Publishing)
            </button>
          )}
        </div>
      </div>

      {/* RIGHT: SELF-CHECK + WHATSAPP PREVIEW */}
      <div className="lg:col-span-5 space-y-5">
        {/* HackerRank-Style Self Check */}
        <div className="bg-slate-900 text-white p-4 rounded-xl shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold">Caption Self-Check</h3>
            <span className={`text-xs font-mono px-2 py-0.5 rounded ${passedCount === captionTests.length ? 'bg-green-600' : 'bg-amber-600'}`}>
              {passedCount}/{captionTests.length} Test Cases Passed
            </span>
          </div>
          <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
            {captionTests.map((tc) => (
              <div key={tc.id} className="flex items-start gap-2 text-xs bg-slate-800 p-2 rounded">
                <span className={tc.passed ? 'text-green-400 font-bold' : 'text-red-400 font-bold'}>
                  {tc.passed ? 'PASS' : 'FAIL'}
                </span>
                <div>
                  <p className="font-medium text-slate-100">{tc.label}</p>
                  {!tc.passed && <p className="text-slate-400 text-[11px]">{tc.hint}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* WhatsApp Community & Group Preview */}
        <div className="bg-[#e5ddd5] p-4 rounded-xl border shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-gray-700">WhatsApp Preview</span>
            <label className="flex items-center gap-1.5 text-xs text-gray-700">
              <input type="checkbox" checked={waWithImage} onChange={(e) => setWaWithImage(e.target.checked)} />
              With Image
            </label>
          </div>
          <div className="bg-white rounded-lg p-2 max-w-[300px] shadow">
            {waWithImage && (
              <div className="w-full h-36 bg-blue-100 rounded mb-2 flex items-center justify-center text-xs text-[#00629B] font-medium">
                [Event Flyer Image Preview]
              </div>
            )}
            <p className="text-[13px] whitespace-pre-wrap leading-snug text-gray-900">
              {displayedWaText || 'Your caption preview will appear here...'}
            </p>
            {shouldTruncate && (
              <button
                type="button"
                onClick={() => setWaExpanded(true)}
                className="text-[#027eb5] text-xs font-medium mt-1"
              >
                Read more
              </button>
            )}
            <div className="text-right text-[10px] text-gray-400 mt-1">19:33 ✓✓</div>
          </div>
        </div>
      </div>
    </div>
  );
}
