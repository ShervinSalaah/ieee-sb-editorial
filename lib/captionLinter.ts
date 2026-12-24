import { normalizeToPlainText } from './unicode';

export interface TestCaseResult {
  id: string;
  label: string;
  passed: boolean;
  hint: string;
}

const EMOJI_REGEX = /\p{Extended_Pictographic}/u;
const DATE_FORMAT_REGEX = /\b\d{1,2}(st|nd|rd|th)\s+of\s+(January|February|March|April|May|June|July|August|September|October|November|December),\s+\d{4}\b/i;

export function runCaptionSelfCheck(caption: string, eventName = ''): TestCaseResult[] {
  const plain = normalizeToPlainText(caption).trim();
  const lines = plain.split('\n').map((l) => l.trim()).filter(Boolean);
  const rawLines = caption.split('\n').map((l) => l.trim()).filter(Boolean);

  const headline = lines[0] || '';
  const rawHeadline = rawLines[0] || '';
  const headlineWords = headline.replace(/[^\w\s]/g, '').split(/\s+/).filter(Boolean);

  // Check if headline has emoji at start
  const hasStartEmoji = EMOJI_REGEX.test(Array.from(rawHeadline)[0] || '');

  // Check bold unicode in headline
  const hasBoldHeadline = /[\u{1D5D4}-\u{1D607}\u{1D63C}-\u{1D66F}]/u.test(rawHeadline);

  // Check italic unicode in concluding sentence
  const hasItalicConclusion = /[\u{1D608}-\u{1D63B}\u{1D63C}-\u{1D66F}]/u.test(caption);

  // Check Title Case on headline
  const isTitleCase =
    headlineWords.length > 0 &&
    headlineWords.every((w) => w[0] === w[0].toUpperCase() || ['of', 'to', 'in', 'the', 'and', 'for'].includes(w.toLowerCase()));

  // Check footer keywords
  const hasFooter = plain.includes('Caption by:') && plain.includes('#IEEESBUOM');

  // Check spacing between full stop and emoji
  const badPunctuation = /\.\p{Extended_Pictographic}/u.test(caption);

  // Check date format if a year is present
  const containsYear = /\b20\d{2}\b/.test(plain);
  const dateOk = !containsYear || DATE_FORMAT_REGEX.test(plain);

  // Check event name bolded if provided
  const eventMentioned = eventName ? plain.toLowerCase().includes(eventName.toLowerCase()) : true;

  return [
    {
      id: 'headline_length',
      label: 'Headline ≤ 10 words',
      passed: headlineWords.length > 0 && headlineWords.length <= 10,
      hint: `Currently ${headlineWords.length} words. Keep it direct and under 10 words.`,
    },
    {
      id: 'headline_bold',
      label: 'Headline is Bold (Unicode)',
      passed: hasBoldHeadline,
      hint: 'Use the B button or Ctrl+B to type the headline in bold Unicode.',
    },
    {
      id: 'headline_title_case',
      label: 'Headline uses Title Case',
      passed: isTitleCase,
      hint: 'Capitalize the first letter of each major word (e.g., The Algorithmic Coding Competition).',
    },
    {
      id: 'headline_emoji',
      label: 'Emoji at start of Headline',
      passed: hasStartEmoji,
      hint: 'Start your headline with a relevant emoji.',
    },
    {
      id: 'italic_cta',
      label: 'Concluding sentence / CTA in Italic',
      passed: hasItalicConclusion,
      hint: 'Use the I button or Ctrl+I for your concluding call-to-action.',
    },
    {
      id: 'space_after_period',
      label: 'Space between full stop & emoji (. )',
      passed: !badPunctuation,
      hint: 'Always leave a space between a full stop and an emoji.',
    },
    {
      id: 'date_format',
      label: 'Date format: xxth of Month, YYYY',
      passed: dateOk,
      hint: 'Format dates like "24th of December, 2026".',
    },
    {
      id: 'footer_present',
      label: 'Footer & Hashtags included',
      passed: hasFooter,
      hint: 'Click "Add Footer" to insert Caption by, Design by, and hashtags.',
    },
    {
      id: 'event_name',
      label: 'Event name referenced cleanly',
      passed: eventMentioned,
      hint: eventName ? `Include "${eventName}" in your caption.` : 'Optional.',
    },
  ];
}

export function runFlyerSelfCheck(flyerText: string): TestCaseResult[] {
  const lines = flyerText.split('\n').map((l) => l.trim()).filter(Boolean);
  const headlineWords = (lines[0] || '').split(/\s+/).filter(Boolean);
  const hasCta = /\b(register|apply|join|sign up|learn more|submit|enroll|attend|rsvp)\b/i.test(flyerText);

  return [
    {
      id: 'flyer_lines',
      label: 'Max 3 lines',
      passed: lines.length > 0 && lines.length <= 3,
      hint: `Currently ${lines.length} lines. Flyers allow max 3 lines.`,
    },
    {
      id: 'flyer_headline',
      label: 'Headline ≤ 3 words',
      passed: headlineWords.length > 0 && headlineWords.length <= 3,
      hint: `Currently ${headlineWords.length} words. Keep flyer headline ≤ 3 words.`,
    },
    {
      id: 'flyer_cta',
      label: 'Clear CTA present',
      passed: hasCta,
      hint: 'Include a direct action like "Register Now" or "Apply Today".',
    },
  ];
}
