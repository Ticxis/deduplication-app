import styles from '../DuplicatePreview/DuplicatePreview.module.css';

const PRIORITY_LABELS = ['Primary', 'Secondary', 'Tertiary', 'Quaternary', 'Quinary'];

function priorityLabel(index) {
  return PRIORITY_LABELS[index] || `Priority ${index + 1}`;
}

/**
 * Shows every cross-sheet duplicate group before anything is removed — same
 * "keep last occurrence, review before removing" shape as DuplicatePreview,
 * except a group's rows can come from different sheets, so each row is
 * labeled with its source sheet and "last occurrence" is across the whole
 * pool (see dedupe.js's findCrossSheetDuplicateGroups).
 */
export function CrossSheetDuplicatePreview({ roleConfigs, duplicateGroups, onConfirmRemoval, onCancel }) {
  const totalToRemove = duplicateGroups.reduce((sum, g) => sum + g.removeItems.length, 0);

  if (duplicateGroups.length === 0) {
    return (
      <div className="card animate-in">
        <p className={styles.noDuplicates}>
          No duplicates found across sheets based on the matching fields you configured.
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
          {duplicateGroups.length === 1 ? '' : 's'} across sheets, affecting{' '}
          <strong>{totalToRemove}</strong> row{totalToRemove === 1 ? '' : 's'} that will be removed.
          Within each group, the <strong>last matching row is kept</strong> and the rest are removed —
          sheet order in the workbook, then row order within a sheet, decides which is last.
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
            </div>

            <table className={styles.groupTable}>
              <thead>
                <tr>
                  <th>Sheet</th>
                  <th>Row</th>
                  <th>Status</th>
                  {roleConfigs.map((role, i) => (
                    <th key={role.id}>
                      {priorityLabel(i)}
                      {i === 0 && <span className={styles.primaryTag}> (primary)</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {group.items.map((item) => {
                  const isKept = item.order === group.keepItem.order;
                  return (
                    <tr key={`${item.sheetName}-${item.rowIndexInSheet}`} className={isKept ? 'cell-kept' : 'cell-removed'}>
                      <td>{item.sheetName}</td>
                      <td>{item.rowIndexInSheet + 1}</td>
                      <td>{isKept ? 'Kept' : 'Removed'}</td>
                      {item.roleValues.map((value, i) => (
                        <td key={i}>{String(value)}</td>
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
          Back to field mapping
        </button>
        <button className="btn btn-danger" onClick={onConfirmRemoval}>
          Remove {totalToRemove} duplicate row{totalToRemove === 1 ? '' : 's'}
        </button>
      </div>
    </div>
  );
}
