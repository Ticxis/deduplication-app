/**
 * Heuristic for guessing whether the first row of a parsed sheet is a
 * header row. This is a *suggestion* only — the UI always asks the user
 * to confirm (see HeaderConfirm component) rather than silently trusting it,
 * since a wrong guess here would mislabel real data as a column name.
 *
 * Heuristic: compare the "shape" of row 0 against the next few rows.
 * Header rows tend to be all-text and have no exact repeats with the data
 * rows below them. If row 0 looks meaningfully different in type profile
 * from the rows beneath it, it's likely a header.
 *
 * @param {string[][]} rows raw 2D array (no header assumption applied yet)
 * @returns {{ likelyHeader: boolean, confidence: number }}
 */
export function detectHeaderRow(rows) {
  if (!rows || rows.length < 2) {
    return { likelyHeader: true, confidence: 0.5 };
  }

  const firstRow = rows[0];
  const sampleRows = rows.slice(1, Math.min(rows.length, 11)); // up to 10 data rows

  const isNumericLike = (value) => value !== '' && !Number.isNaN(Number(String(value).replace(/,/g, ''))); 

  const firstRowNumericCount = firstRow.filter(isNumericLike).length;

  const sampleNumericRatios = sampleRows.map((row) => {
    const numericCount = row.filter(isNumericLike).length;
    return row.length ? numericCount / row.length : 0;
  });
  const avgSampleNumericRatio =
    sampleNumericRatios.reduce((sum, r) => sum + r, 0) / (sampleNumericRatios.length || 1);

  const firstRowNumericRatio = firstRow.length ? firstRowNumericCount / firstRow.length : 0;

  // If the first row is much less numeric than the data rows below it,
  // it's a strong signal it's a header (labels vs. actual values).
  const numericGap = avgSampleNumericRatio - firstRowNumericRatio;

  // Also check for exact-duplicate values between row 0 and sample rows —
  // real headers are rarely repeated verbatim as data values.
  const firstRowValues = new Set(firstRow.map((v) => String(v).trim().toLowerCase()));
  const repeatCount = sampleRows.reduce((count, row) => {
    return count + row.filter((v) => firstRowValues.has(String(v).trim().toLowerCase()) && String(v).trim() !== '').length;
  }, 0);

  let confidence = 0.5 + numericGap * 0.4;
  if (repeatCount > 0) confidence -= 0.15;
  confidence = Math.max(0, Math.min(1, confidence));

  return {
    likelyHeader: confidence >= 0.5,
    confidence,
  };
}
