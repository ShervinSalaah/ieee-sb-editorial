export type FormatMode = {
  bold: boolean;
  italic: boolean;
  strike: boolean;
};

const toBoldChar = (c: string): string => {
  const code = c.charCodeAt(0);
  if (code >= 65 && code <= 90) return String.fromCodePoint(0x1d5d4 + (code - 65)); // A-Z
  if (code >= 97 && code <= 122) return String.fromCodePoint(0x1d5ee + (code - 97)); // a-z
  if (code >= 48 && code <= 57) return String.fromCodePoint(0x1d7ec + (code - 48)); // 0-9
  return c;
};

const toItalicChar = (c: string): string => {
  const code = c.charCodeAt(0);
  if (code >= 65 && code <= 90) return String.fromCodePoint(0x1d608 + (code - 65)); // A-Z
  if (code >= 97 && code <= 122) return String.fromCodePoint(0x1d622 + (code - 97)); // a-z
  return c;
};

const toBoldItalicChar = (c: string): string => {
  const code = c.charCodeAt(0);
  if (code >= 65 && code <= 90) return String.fromCodePoint(0x1d63c + (code - 65)); // A-Z
  if (code >= 97 && code <= 122) return String.fromCodePoint(0x1d656 + (code - 97)); // a-z
  return c;
};

export function applyUnicodeFormatting(text: string, mode: FormatMode): string {
  if (!mode.bold && !mode.italic && !mode.strike) return text;
  return Array.from(text)
    .map((ch) => {
      let out = ch;
      if (mode.bold && mode.italic) out = toBoldItalicChar(ch);
      else if (mode.bold) out = toBoldChar(ch);
      else if (mode.italic) out = toItalicChar(ch);
      if (mode.strike && ch.trim() !== '') out += '\u0336';
      return out;
    })
    .join('');
}

// Normalizes bold/italic Unicode back to plain ASCII for self-check linting
export function normalizeToPlainText(text: string): string {
  return text.normalize('NFKD').replace(/\u0336/g, '');
}
