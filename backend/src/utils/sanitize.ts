function stripControlChars(input: string): string {
  let result = '';
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    // Keep printable characters plus standard whitespace (\t, \n, \r).
    if (code === 9 || code === 10 || code === 13 || (code >= 32 && code !== 127)) {
      result += input[i];
    }
  }
  return result;
}

/**
 * Strips null bytes, non-printable ASCII control characters, HTML tags, and stray angle brackets
 * from user-supplied text fields to prevent stored XSS and malformed input.
 */
export function sanitizePlainText(input: string): string {
  return stripControlChars(input)
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Neutralizes spreadsheet formula injection (CWE-1236) when exporting user text to Excel/CSV.
 */
export function escapeSpreadsheetFormula(value: string): string {
  if (/^[=+\-@\t\r]/.test(value)) {
    return `'${value}`;
  }
  return value;
}
