import * as XLSX from 'xlsx';

const SUPPORTED_EXTENSIONS = ['.xlsx', '.xls', '.csv'];

export function isSupportedFile(file) {
  const name = file?.name?.toLowerCase() || '';
  return SUPPORTED_EXTENSIONS.some((ext) => name.endsWith(ext));
}

/**
 * Reads an uploaded file into a parsed SheetJS workbook. Sheet selection and
 * row extraction are kept as separate steps (see sheetToRows) so the app can
 * ask the user which sheet to use — for a .csv this is always a single
 * implicit sheet, but .xlsx/.xls files may contain several.
 *
 * @returns {Promise<{ workbook: import('xlsx').WorkBook, sheetNames: string[] }>}
 */
export function parseWorkbook(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('file-read-error'));

    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target.result);
        const workbook = XLSX.read(data, { type: 'array', cellDates: true });
        resolve({ workbook, sheetNames: workbook.SheetNames });
      } catch (error) {
        reject(error);
      }
    };

    reader.readAsArrayBuffer(file);
  });
}

/**
 * Extracts one sheet's raw 2D array of rows (no header assumption made here
 * — header detection is a separate, explicit step so the user can confirm
 * or override it before the data is shaped into objects).
 *
 * @returns {string[][]}
 */
export function sheetToRows(workbook, sheetName) {
  const sheet = workbook.Sheets[sheetName];
  return XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
}

/**
 * Shapes a sheet's raw 2D array into { headers, rows } once the header-row
 * decision is known. Pulled out as a pure function (rather than inlined in
 * useFileData's dataset memo) so callers that need a sheet's shaped data
 * synchronously — e.g. the cross-sheet workflow, which collects every
 * sheet's data as the user confirms each one in turn — don't have to wait
 * on a React re-render to read it back out of state.
 *
 * @param {string[][]} rawRows
 * @param {boolean} useFirstRowAsHeader
 * @returns {{ headers: string[], rows: Record<string, any>[] }}
 */
export function shapeSheetRows(rawRows, useFirstRowAsHeader) {
  const headers = useFirstRowAsHeader
    ? rawRows[0].map((h, i) => (h === '' ? `Column ${i + 1}` : String(h)))
    : rawRows[0].map((_, i) => `Column ${i + 1}`);

  const dataRows = useFirstRowAsHeader ? rawRows.slice(1) : rawRows;

  const rows = dataRows.map((rowArray) => {
    const rowObject = {};
    headers.forEach((header, i) => {
      rowObject[header] = rowArray[i] ?? '';
    });
    return rowObject;
  });

  return { headers, rows };
}
