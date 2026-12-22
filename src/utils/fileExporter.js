import * as XLSX from 'xlsx';

/**
 * Triggers a browser download of an array of row objects.
 * @param {Record<string, any>[]} rows
 * @param {string[]} headers
 * @param {'xlsx' | 'csv'} format
 * @param {string} filename base filename, without extension
 */
export function downloadDataset(rows, headers, format, filename = 'deduplicated-data') {
  const worksheet = XLSX.utils.json_to_sheet(rows, { header: headers });
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');

  const bookType = format === 'csv' ? 'csv' : 'xlsx';
  XLSX.writeFile(workbook, `${filename}.${bookType}`, { bookType });
}

/**
 * Triggers a browser download of a multi-sheet .xlsx workbook — used when
 * every sheet in the original upload has been deduplicated independently
 * and needs to come back out as a single file. .csv has no multi-sheet
 * equivalent, so this is xlsx-only.
 *
 * @param {Array<{ name: string, headers: string[], rows: Record<string, any>[] }>} sheets
 * @param {string} filename base filename, without extension
 */
export function downloadWorkbook(sheets, filename = 'deduplicated-workbook') {
  const workbook = XLSX.utils.book_new();
  sheets.forEach(({ name, headers, rows }) => {
    const worksheet = XLSX.utils.json_to_sheet(rows, { header: headers });
    XLSX.utils.book_append_sheet(workbook, worksheet, name);
  });
  XLSX.writeFile(workbook, `${filename}.xlsx`, { bookType: 'xlsx' });
}
