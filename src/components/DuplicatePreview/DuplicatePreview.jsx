import styles from './DuplicatePreview.module.css';

/**
 * Shows every detected duplicate group before anything is removed.
 * Within each group, the row that will be KEPT (last occurrence, per the
 * app's fixed resolution rule) is marked distinctly from the rows that
 * will be REMOVED. Every selected column's value is shown per row — since
 * all of them had to match for the group to form, this is a record of
 * what matched, not just context.
 */
export function DuplicatePreview({ headers, columnConfigs, duplicateGroups, onConfirmRemoval, onCancel }) {
  const totalToRemove = duplicateGroups.reduce((sum, g) => sum + g.removeIndices.length, 0);

  if (duplicateGroups.length === 0) {
    return (
      <div className="card animate-in">
        <p className={styles.noDuplicates}>
          No duplicates found based on the column(s) you selected.
        </p>
        <div className={styles.actions}>
          <button className="btn btn-secondary" onClick={onCancel}>
            Back
          </button>
          <button className="btn btn-primary" onClick={onConfirmRemoval}>
            Continue
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className={styles.summaryRow}>
        <p className={styles.summary}>
          Found <strong>{duplicateGroups.length}</strong> duplicate group
          {duplicateGroups.length === 1 ? '' : 's'}, affecting <strong>{totalToRemove}</strong> row
          {totalToRemove === 1 ? '' : 's'} that will be removed. Within each group, the{' '}
          <strong>last matching row is kept</strong> and the rest are removed.
        </p>
      </div>

      <div className={styles.groupList}>
        {duplicateGroups.map((group, groupIndex) => (
          <div
            key={group.key}
            className={`card animate-in ${styles.groupCard}`}
            style={{ animationDelay: `${Math.min(groupIndex, 10) * 40}ms` }}
          >
            <div className={styles.groupHeader}>
              <span className="badge badge-accent">Group {groupIndex + 1}</span>
              <span className={styles.groupKey}>
                {columnConfigs[0].column}: "{group.items[0].row[columnConfigs[0].column]}"
              </span>
            </div>

            <table className={styles.groupTable}>
              <thead>
                <tr>
                  <th>Row</th>
                  <th>Status</th>
                  {columnConfigs.map((c, i) => (
                    <th key={c.column}>
                      {c.column}
                      {i === 0 && <span className={styles.primaryTag}> (primary)</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {group.items.map((item) => {
                  const isKept = item.index === group.keepIndex;
                  return (
                    <tr key={item.index} className={isKept ? 'cell-kept' : 'cell-removed'}>
                      <td>{item.index + 1}</td>
                      <td>{isKept ? 'Kept' : 'Removed'}</td>
                      {columnConfigs.map((c) => (
                        <td key={c.column}>{String(item.row[c.column] ?? '')}</td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ))}
      </div>

      <div className={styles.actions}>
        <button className="btn btn-secondary" onClick={onCancel}>
          Back to column selection
        </button>
        <button className="btn btn-danger" onClick={onConfirmRemoval}>
          Remove {totalToRemove} duplicate row{totalToRemove === 1 ? '' : 's'}
        </button>
      </div>
    </div>
  );
}
