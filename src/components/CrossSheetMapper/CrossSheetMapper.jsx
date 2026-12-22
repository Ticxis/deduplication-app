import styles from './CrossSheetMapper.module.css';

const PRIORITY_LABELS = ['Primary', 'Secondary', 'Tertiary', 'Quaternary', 'Quinary'];

function priorityLabel(index) {
  return PRIORITY_LABELS[index] || `Priority ${index + 1}`;
}

/**
 * Lets the user define "matching fields" for cross-sheet deduplication and,
 * for each field, map which column represents it in every participating
 * sheet — sheets aren't assumed to share column names. A sheet left as
 * "— not used —" for a field contributes a blank value for it on that
 * sheet's rows (see dedupe.js's findCrossSheetDuplicateGroups for how
 * blanks are then handled).
 */
export function CrossSheetMapper({
  sheetDatasets,
  roles,
  onAddRole,
  onRemoveRole,
  onSetMapping,
  onToggleRemoveSpaces,
  onMoveUp,
  onMoveDown,
  onFindDuplicates,
  canFindDuplicates,
}) {
  return (
    <div>
      <p className={styles.helpText}>
        Define one or more matching fields. For each, choose which column represents it in{' '}
        <strong>every</strong> sheet — sheets don't need matching column names. Leave a sheet as{' '}
        <strong>— not used —</strong> to exclude it from that field. Matching is always
        case-insensitive; the <strong>Primary</strong> field is the only one where a blank value
        never counts as a match.
      </p>

      {roles.length === 0 && <p className={styles.empty}>No matching fields yet.</p>}

      {roles.length > 0 && (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Field</th>
                {sheetDatasets.map((sheet) => (
                  <th key={sheet.name}>{sheet.name}</th>
                ))}
                <th>Options</th>
              </tr>
            </thead>
            <tbody>
              {roles.map((role, index) => (
                <tr key={role.id}>
                  <td>
                    <span className={`badge ${index === 0 ? 'badge-accent' : 'badge-muted'}`}>
                      {priorityLabel(index)}
                    </span>
                  </td>
                  {sheetDatasets.map((sheet) => (
                    <td key={sheet.name}>
                      <select
                        className={styles.select}
                        value={role.mapping[sheet.name] || ''}
                        onChange={(e) => onSetMapping(role.id, sheet.name, e.target.value)}
                      >
                        <option value="">— not used —</option>
                        {sheet.headers.map((header) => (
                          <option key={header} value={header}>
                            {header}
                          </option>
                        ))}
                      </select>
                    </td>
                  ))}
                  <td>
                    <label className={styles.checkboxRow}>
                      <input
                        type="checkbox"
                        checked={role.removeSpaces}
                        onChange={() => onToggleRemoveSpaces(role.id)}
                      />
                      Ignore spaces
                    </label>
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
                        disabled={index === roles.length - 1}
                        aria-label="Move down"
                        title="Decrease priority"
                      >
                        ↓
                      </button>
                      <button
                        className={styles.iconBtn}
                        onClick={() => onRemoveRole(role.id)}
                        aria-label="Remove field"
                        title="Remove"
                      >
                        ×
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className={styles.footerActions}>
        <button className="btn btn-secondary" onClick={onAddRole}>
          + Add matching field
        </button>
        <button className="btn btn-primary" onClick={onFindDuplicates} disabled={!canFindDuplicates}>
          Find duplicates across sheets
        </button>
      </div>
    </div>
  );
}
