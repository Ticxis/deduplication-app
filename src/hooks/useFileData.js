import { useCallback, useMemo, useState } from 'react';
import { parseWorkbook, sheetToRows, shapeSheetRows } from '../utils/fileParser.js';
import { detectHeaderRow } from '../utils/headerDetection.js';

/**
 * Owns: the parsed workbook, sheet selection, raw parsed rows, the
 * header-row suggestion, and the user's final decision on whether row 0 is
 * a header. Shapes the raw 2D array into { headers, rows } once both the
 * sheet and header decisions are made.
 *
 * A workbook with more than one sheet requires an explicit user choice
 * (selectedSheet stays null until confirmSheetSelection is called) rather
 * than silently defaulting to the first sheet.
 */
export function useFileData() {
  const [fileName, setFileName] = useState(null);
  const [workbook, setWorkbook] = useState(null);
  const [sheetNames, setSheetNames] = useState([]);
  const [selectedSheet, setSelectedSheet] = useState(null); // null = not yet decided
  const [rawRows, setRawRows] = useState(null); // string[][], no header assumption
  const [headerSuggestion, setHeaderSuggestion] = useState(null); // { likelyHeader, confidence }
  const [hasHeaderRow, setHasHeaderRow] = useState(null); // null = not yet decided
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadSheet = useCallback((wb, sheetName) => {
    const rows = sheetToRows(wb, sheetName);
    const suggestion = detectHeaderRow(rows);
    setSelectedSheet(sheetName);
    setRawRows(rows);
    setHeaderSuggestion(suggestion);
    setHasHeaderRow(null); // force explicit confirmation every time
  }, []);

  const loadFile = useCallback(async (file) => {
    setIsLoading(true);
    setError(null);
    try {
      const { workbook: wb, sheetNames: names } = await parseWorkbook(file);
      setFileName(file.name);
      setWorkbook(wb);
      setSheetNames(names);
      setSelectedSheet(null);
      setRawRows(null);
      setHeaderSuggestion(null);
      setHasHeaderRow(null);

      if (names.length === 1) {
        loadSheet(wb, names[0]); // only one possible choice — nothing to ask
      }
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [loadSheet]);

  const confirmSheetSelection = useCallback(
    (sheetName) => {
      if (!workbook) return;
      loadSheet(workbook, sheetName);
    },
    [workbook, loadSheet]
  );

  const confirmHeaderDecision = useCallback((useFirstRowAsHeader) => {
    setHasHeaderRow(useFirstRowAsHeader);
  }, []);

  const dataset = useMemo(() => {
    if (!rawRows || hasHeaderRow === null) return null;
    const { headers, rows } = shapeSheetRows(rawRows, hasHeaderRow);
    return { headers, rows, fileName };
  }, [rawRows, hasHeaderRow, fileName]);

  const reset = useCallback(() => {
    setFileName(null);
    setWorkbook(null);
    setSheetNames([]);
    setSelectedSheet(null);
    setRawRows(null);
    setHeaderSuggestion(null);
    setHasHeaderRow(null);
    setError(null);
  }, []);

  return {
    fileName,
    sheetNames,
    selectedSheet,
    rawRows,
    headerSuggestion,
    hasHeaderRow,
    dataset,
    isLoading,
    error,
    loadFile,
    confirmSheetSelection,
    confirmHeaderDecision,
    reset,
  };
}
