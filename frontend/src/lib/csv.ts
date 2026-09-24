/**
 * One CSV exporter for the whole app.
 *
 * Every "Export as CSV" button in the ERP calls `exportCsv`, so the files all
 * look the same: a header row, RFC-4180 quoting, a UTF-8 BOM (so Excel on a
 * Sinhala/Windows machine opens it without mangling characters) and a
 * date-stamped filename.
 *
 * It exports exactly what is on screen — the caller passes the already
 * filtered/searched rows, which is what people expect from an export button.
 */

export type CsvColumn<T> = {
  /** Column heading written into the file. */
  header: string;
  /** Pull the cell value out of the row. Return null/undefined for blank. */
  value: (row: T) => string | number | boolean | null | undefined;
};

/** Quote a single field per RFC 4180 and neutralise spreadsheet formula injection. */
function cell(v: string | number | boolean | null | undefined): string {
  if (v == null) return '';
  let s = String(v);
  // A leading =, +, - or @ makes Excel treat the text as a formula.
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

/**
 * Build the CSV and hand it to the browser as a download.
 *
 * @param filename base name, without the extension — a date is appended
 * @param columns  headers + accessors, in the order they should appear
 * @param rows     the rows currently visible on screen
 */
export function exportCsv<T>(filename: string, columns: CsvColumn<T>[], rows: T[]): void {
  const lines = [
    columns.map(c => cell(c.header)).join(','),
    ...rows.map(r => columns.map(c => cell(c.value(r))).join(',')),
  ];
  const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** dd/mm/yyyy for CSV cells and detail popups. Blank for null. */
export const csvDate = (d: string | null | undefined) =>
  d ? new Date(d).toLocaleDateString('en-GB') : '';

/** dd/mm/yyyy hh:mm for CSV cells and detail popups. Blank for null. */
export const csvDateTime = (d: string | null | undefined) =>
  d ? new Date(d).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' }) : '';
