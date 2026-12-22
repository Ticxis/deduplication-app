/**
 * Normalizes a cell value for comparison, per the app's fixed matching
 * rules: always case-insensitive, with per-column optional space removal.
 *
 * @param {any} value
 * @param {{ removeSpaces: boolean }} options
 */
export function normalizeForMatch(value, { removeSpaces = false } = {}) {
  let str = String(value ?? '').trim();
  if (removeSpaces) str = str.replace(/\s+/g, '');
  return str.toLowerCase();
}

/**
 * Finds duplicate groups by requiring EVERY selected column to match —
 * a composite key across all of columnConfigs, not just the primary one.
 * Two rows sharing the same primary value (e.g. phone number) but differing
 * on a secondary column (e.g. name) are NOT considered duplicates.
 *
 * Blank values count as equal to each other on secondary/tertiary columns
 * (two rows both missing a middle name doesn't break the match). The
 * primary column is the exception: a blank primary value is never treated
 * as a match, even against another blank — an empty key isn't meaningful,
 * so those rows are skipped entirely rather than grouped together.
 *
 * @param {Record<string, any>[]} rows
 * @param {Array<{ column: string, removeSpaces: boolean }>} columnConfigs
 *   ordered: index 0 is primary, 1 is secondary, etc. All are part of the match.
 * @returns {Array<{
 *   key: string,
 *   items: Array<{ row: Record<string, any>, index: number }>,
 *   keepIndex: number,
 *   removeIndices: number[]
 * }>}
 */
export function findDuplicateGroups(rows, columnConfigs) {
  if (!columnConfigs || columnConfigs.length === 0) return [];

  const primaryConfig = columnConfigs[0];
  const groups = new Map();

  rows.forEach((row, index) => {
    const primaryKey = normalizeForMatch(row[primaryConfig.column], { removeSpaces: primaryConfig.removeSpaces });
    if (!primaryKey) return; // skip blanks on the primary column — not a meaningful duplicate key

    const compositeKey = columnConfigs
      .map((config) => normalizeForMatch(row[config.column], { removeSpaces: config.removeSpaces }))
      .join('');

    if (!groups.has(compositeKey)) groups.set(compositeKey, []);
    groups.get(compositeKey).push({ row, index });
  });

  const duplicateGroups = [];
  groups.forEach((items, key) => {
    if (items.length < 2) return;

    // Resolution rule (fixed, per app design): keep the LAST occurrence,
    // mark the rest for removal.
    const keepItem = items[items.length - 1];
    const removeIndices = items.filter((item) => item.index !== keepItem.index).map((item) => item.index);

    duplicateGroups.push({
      key,
      items,
      keepIndex: keepItem.index,
      removeIndices,
    });
  });

  return duplicateGroups;
}

/**
 * Applies the fixed "keep last, remove rest" resolution across all
 * duplicate groups and returns the cleaned dataset.
 */
export function resolveDuplicates(rows, duplicateGroups) {
  const toRemove = new Set();
  duplicateGroups.forEach((group) => {
    group.removeIndices.forEach((index) => toRemove.add(index));
  });

  const cleanedRows = rows.filter((_row, index) => !toRemove.has(index));

  return {
    cleanedRows,
    removedCount: toRemove.size,
    removedIndices: toRemove,
  };
}

/**
 * Cross-sheet counterpart to findDuplicateGroups: matches rows pooled from
 * MULTIPLE sheets instead of one. Sheets aren't assumed to share column
 * names, so each "matching field" (roleConfigs entry) carries a per-sheet
 * column mapping rather than a single column name — a row's value for a
 * field is read from whichever column that field is mapped to *in the row's
 * own sheet*. A sheet left unmapped for a field contributes a blank value
 * for it (same blank-handling rules as the single-sheet version: blank never
 * matches on the primary field, blank matches blank on the rest).
 *
 * "Last occurrence" is defined across the whole pool: sheets in the order
 * given, rows within a sheet in their original order — so a later sheet's
 * row can cause an earlier sheet's row to be the one marked for removal.
 *
 * @param {Array<{ name: string, headers: string[], rows: Record<string, any>[] }>} sheetDatasets
 *   in workbook order
 * @param {Array<{ id: string, removeSpaces: boolean, mapping: Record<string, string|null> }>} roleConfigs
 *   ordered: index 0 is primary, 1 is secondary, etc. mapping is sheetName -> column name (or null).
 * @returns {Array<{
 *   key: string,
 *   items: Array<{ sheetName: string, rowIndexInSheet: number, row: Record<string, any>, order: number, roleValues: any[] }>,
 *   keepItem: object,
 *   removeItems: object[]
 * }>}
 */
export function findCrossSheetDuplicateGroups(sheetDatasets, roleConfigs) {
  if (!roleConfigs || roleConfigs.length === 0) return [];

  const primaryRole = roleConfigs[0];
  const groups = new Map();
  let order = 0;

  sheetDatasets.forEach(({ name: sheetName, rows }) => {
    rows.forEach((row, rowIndexInSheet) => {
      const currentOrder = order++;

      const primaryColumn = primaryRole.mapping[sheetName];
      const primaryKey = primaryColumn
        ? normalizeForMatch(row[primaryColumn], { removeSpaces: primaryRole.removeSpaces })
        : '';
      if (!primaryKey) return; // blank (or unmapped) primary field — not a meaningful duplicate key

      const compositeKey = roleConfigs
        .map((role) => {
          const column = role.mapping[sheetName];
          return column ? normalizeForMatch(row[column], { removeSpaces: role.removeSpaces }) : '';
        })
        .join('');

      const roleValues = roleConfigs.map((role) => {
        const column = role.mapping[sheetName];
        return column ? row[column] ?? '' : '';
      });

      if (!groups.has(compositeKey)) groups.set(compositeKey, []);
      groups.get(compositeKey).push({ sheetName, rowIndexInSheet, row, order: currentOrder, roleValues });
    });
  });

  const duplicateGroups = [];
  groups.forEach((items, key) => {
    if (items.length < 2) return;

    const sorted = [...items].sort((a, b) => a.order - b.order);
    const keepItem = sorted[sorted.length - 1];
    const removeItems = sorted.filter((item) => item.order !== keepItem.order);

    duplicateGroups.push({ key, items: sorted, keepItem, removeItems });
  });

  return duplicateGroups;
}

/**
 * Cross-sheet counterpart to resolveDuplicates: applies removal per sheet
 * (a row is only ever removed from the sheet it actually lives in) and
 * returns every sheet's cleaned rows, preserving each sheet's own headers.
 *
 * @param {Array<{ name: string, headers: string[], rows: Record<string, any>[] }>} sheetDatasets
 * @param {ReturnType<typeof findCrossSheetDuplicateGroups>} duplicateGroups
 * @returns {Array<{ name: string, headers: string[], cleanedRows: Record<string, any>[], removedCount: number }>}
 */
export function resolveCrossSheetDuplicates(sheetDatasets, duplicateGroups) {
  const removeBySheet = new Map(); // sheetName -> Set(rowIndexInSheet)
  duplicateGroups.forEach((group) => {
    group.removeItems.forEach(({ sheetName, rowIndexInSheet }) => {
      if (!removeBySheet.has(sheetName)) removeBySheet.set(sheetName, new Set());
      removeBySheet.get(sheetName).add(rowIndexInSheet);
    });
  });

  return sheetDatasets.map(({ name, headers, rows }) => {
    const toRemove = removeBySheet.get(name) || new Set();
    const cleanedRows = rows.filter((_row, index) => !toRemove.has(index));
    return { name, headers, cleanedRows, removedCount: toRemove.size };
  });
}
