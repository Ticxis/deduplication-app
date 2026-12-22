import styles from './PreviewTable.module.css';

const DEFAULT_LIMIT = 100;

/**
 * Renders a scrollable preview table. Optionally accepts a set of row
 * indices to visually mark as "will be removed" / "will be kept" — used by
 * the duplicate-preview step; plain uploads just show data with no marks.
 */
export function PreviewTable({
  headers,
  rows,
  limit = DEFAULT_LIMIT,
  removedIndices,
  keptIndices,
  rowIndexOffset = 0,
}) {
  const visibleRows = rows.slice(0, limit);

  return (
    <div className={styles.wrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th className={styles.indexCol}>#</th>
            {headers.map((header) => (
              <th key={header}>{header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visibleRows.map((row, i) => {
            const absoluteIndex = i + rowIndexOffset;
            const isRemoved = removedIndices?.has(absoluteIndex);
            const isKept = keptIndices?.has(absoluteIndex);
            const rowClass = isRemoved ? styles.removedRow : isKept ? styles.keptRow : '';

            return (
              <tr key={absoluteIndex} className={rowClass}>
                <td className={styles.indexCol}>{absoluteIndex + 1}</td>
                {headers.map((header) => (
                  <td key={header}>{String(row[header] ?? '')}</td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      {rows.length > limit && (
        <p className={styles.truncatedNotice}>
          Showing {limit} of {rows.length} rows.
        </p>
      )}
    </div>
  );
}
