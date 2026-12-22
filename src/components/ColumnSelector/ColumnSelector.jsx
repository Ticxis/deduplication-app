import styles from './ColumnSelector.module.css';

const PRIORITY_LABELS = ['Primary', 'Secondary', 'Tertiary', 'Quaternary', 'Quinary'];

function priorityLabel(index) {
  return PRIORITY_LABELS[index] || `Priority ${index + 1}`;
}

/**
 * Lets the user pick which columns to use for deduplication and, when more
 * than one is chosen, set their priority order. Every selected column must
 * match for two rows to be flagged as duplicates — e.g. the same phone
 * number with a different name is NOT a duplicate. Index 0 (Primary) is
 * still special in one way: a blank primary value is never treated as a
 * match, while blanks on other columns count as equal to each other.
 *
 * Per column, the user can toggle "ignore spaces when matching" — matching
 * is always case-insensitive regardless of this setting.
 */
export function ColumnSelector({
  headers,
  columnConfigs,
  onAddColumn,
  onRemoveColumn,
  onToggleRemoveSpaces,
  onMoveUp,
  onMoveDown,
  onFindDuplicates,
  canFindDuplicates,
}) {
  const selectedColumns = new Set(columnConfigs.map((c) => c.column));
  const availableColumns = headers.filter((h) => !selectedColumns.has(h));

  return (
    <div>
      <p className={styles.helpText}>
        Choose one or more columns to check for duplicates. Matching is always case-insensitive.{' '}
        <strong>Every selected column must match</strong> for two rows to be flagged as duplicates — e.g. the
        same phone number with a different name will <strong>not</strong> be flagged. Blank values count as
        equal to each other, except on the <strong>primary</strong> column, where a blank never counts as a match.
      </p>

      {availableColumns.length > 0 && (
        <div className={styles.addRow}>
          <select
            className={styles.select}
            value=""
            onChange={(e) => {
              if (e.target.value) onAddColumn(e.target.value);
            }}
          >
            <option value="" disabled>
              Add a column…
            </option>
            {availableColumns.map((header) => (
              <option key={header} value={header}>
                {header}
              </option>
            ))}
          </select>
        </div>
      )}

      {columnConfigs.length === 0 && <p className={styles.empty}>No columns selected yet.</p>}

      <ul className={styles.list}>
        {columnConfigs.map((config, index) => (
          <li key={config.column} className={`${styles.item} animate-in`}>
            <div className={styles.itemHeader}>
              <span className={`badge ${index === 0 ? 'badge-accent' : 'badge-muted'}`}>
                {priorityLabel(index)}
              </span>
              <span className={styles.columnName}>{config.column}</span>

              <div className={styles.itemActions}>
                <button
                  className={styles.iconBtn}
                  onClick={() => onMoveUp(index)}
                  disabled={index === 0}
                  aria-label="Move up"
                  title="Increase priority"
                >
                  ↑
                </button>
                <button
                  className={styles.iconBtn}
                  onClick={() => onMoveDown(index)}
                  disabled={index === columnConfigs.length - 1}
                  aria-label="Move down"
                  title="Decrease priority"
                >
                  ↓
                </button>
                <button
                  className={styles.iconBtn}
                  onClick={() => onRemoveColumn(config.column)}
                  aria-label="Remove column"
                  title="Remove"
                >
                  ×
                </button>
              </div>
            </div>

            <label className={styles.checkboxRow}>
              <input
                type="checkbox"
                checked={config.removeSpaces}
                onChange={() => onToggleRemoveSpaces(config.column)}
              />
              Ignore spaces when matching this column
            </label>
          </li>
        ))}
      </ul>

      <button className="btn btn-primary" onClick={onFindDuplicates} disabled={!canFindDuplicates}>
        Find duplicates
      </button>
    </div>
  );
}
